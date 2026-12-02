/*
 * Unit tests for the Verifirm Hono Cloudflare Worker: health endpoint, rate limiting,
 * CORS, input validation and verdict calculation over the four keyless registers.
 */
import { describe, expect, it } from 'vitest';
import { createWorkerApp } from '../worker/src/index';
import type { LookupResponse } from '../worker/src/types';
import { computeVerdict } from '../worker/src/verdict';

describe('Verifirm Hono Worker', () => {
  it('reports connected sources on /api/health without leaking secrets', async () => {
    const app = createWorkerApp();
    const res = await app.request('http://localhost/api/health', {}, {});
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string; sources: Record<string, boolean> };
    expect(body.status).toBe('ok');
    expect(body.sources.krs).toBe(true);
    expect(Object.keys(body.sources).sort()).toEqual(['gleif', 'krs', 'vat_whitelist', 'vies']);
  });

  it('rejects invalid identifiers and invalid bank accounts with 400', async () => {
    const app = createWorkerApp();
    const badId = await app.request('http://localhost/api/lookup?q=5260250996');
    expect(badId.status).toBe(400);

    const badAccount = await app.request(
      'http://localhost/api/lookup?q=5260250995&account=00000000000000000000000000',
    );
    expect(badAccount.status).toBe(400);
  });

  it('combines MF VAT white list, KRS and VIES into a clear verdict', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes('wl-api.mf.gov.pl')) {
        return new Response(
          JSON.stringify({
            result: {
              subject: {
                name: 'Example Sp. z o.o.',
                nip: '5260250995',
                krs: '0000028860',
                regon: '012100784',
                statusVat: 'Czynny',
                workingAddress: 'Warszawa',
                registrationLegalDate: '2020-01-15',
                accountNumbers: ['61109010140000071219812874'],
              },
            },
          }),
          { status: 200 },
        );
      }
      if (url.includes('api-krs.ms.gov.pl')) {
        return new Response(
          JSON.stringify({
            odpis: {
              dane: {
                dzial1: {
                  danePodmiotu: {
                    nazwa: 'EXAMPLE SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ',
                    formaPrawna: 'SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ',
                  },
                },
              },
            },
          }),
          { status: 200 },
        );
      }
      if (url.includes('vies/rest-api')) {
        return new Response(
          JSON.stringify({ isValid: true, name: 'Example Sp. z o.o.', address: 'Warszawa' }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    };

    const app = createWorkerApp({ fetchImpl: mockFetch });
    const res = await app.request(
      'http://localhost/api/lookup?q=5260250995&account=PL61109010140000071219812874',
      { headers: { Origin: 'https://verifirm.dawidolko.pl' } },
      {},
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://verifirm.dawidolko.pl');
    const body = (await res.json()) as LookupResponse;
    expect(body.verdict).toBe('clear');
    expect(body.company.bankAccountVerified).toBe(true);
    expect(body.registers.map((r) => r.source)).not.toContain('ceidg');
    expect(body.timeline).toHaveLength(1);
  });

  it('returns stop verdict when bank account is not on the VAT white list and enforces rate limit', async () => {
    const verdict = computeVerdict([], false);
    expect(verdict.verdict).toBe('stop');

    const app = createWorkerApp({ rateLimitPerMinute: 1 });
    const first = await app.request('http://localhost/api/lookup?q=bad');
    expect(first.status).toBe(400);
    const second = await app.request('http://localhost/api/lookup?q=bad');
    expect(second.status).toBe(429);
  });
});
