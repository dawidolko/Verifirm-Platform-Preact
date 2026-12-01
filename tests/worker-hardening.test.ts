/*
 * Hardening tests for the Hono Worker and register adapters: VIES service errors, natural
 * person address handling, hostile input, bounded rate-limit memory, fixed upstream hosts,
 * browser-direct mode and verdict edge cases.
 */
import { describe, expect, it } from 'vitest';
import { parseIdentifier } from '../src/lib/identifiers';
import { createWorkerApp } from '../worker/src/index';
import { queryRegisters } from '../worker/src/registers';
import type { LookupResponse, RegisterFinding } from '../worker/src/types';
import { computeVerdict } from '../worker/src/verdict';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

describe('register adapters', () => {
  it('treats a VIES service error as unavailable, never as an invalid number', async () => {
    const mock: typeof fetch = async (input) => {
      if (String(input).includes('vies'))
        return json({ isValid: false, userError: 'MS_MAX_CONCURRENT_REQ' });
      return json({ result: { subject: null } });
    };
    const out = await queryRegisters(parseIdentifier('5260250995'), null, {}, { fetchImpl: mock });
    const vies = out.registers.find((r) => r.source === 'vies');
    expect(vies?.status).toBe('error');
  });

  it('flags a NIP missing from the VAT list as a warning', async () => {
    const mock: typeof fetch = async (input) =>
      String(input).includes('wl-api')
        ? json({ result: { subject: null } })
        : json({ isValid: true });
    const out = await queryRegisters(parseIdentifier('5260250995'), null, {}, { fetchImpl: mock });
    expect(out.registers.find((r) => r.source === 'vat_whitelist')?.status).toBe('warning');
    expect(computeVerdict(out.registers, null).verdict).toBe('check');
  });

  it('never returns a home address or people for a sole trader', async () => {
    const mock: typeof fetch = async (input) => {
      if (String(input).includes('wl-api')) {
        return json({
          result: {
            subject: {
              name: 'Jan Kowalski',
              statusVat: 'Czynny',
              residenceAddress: 'UL. PRYWATNA 1, 00-001 WARSZAWA',
              workingAddress: null,
              krs: null,
              representatives: [{ firstName: 'Jan' }],
              accountNumbers: [],
            },
          },
        });
      }
      return json({ isValid: true });
    };
    const out = await queryRegisters(parseIdentifier('5260250995'), null, {}, { fetchImpl: mock });
    expect(out.company.address).toBeNull();
    expect(JSON.stringify(out)).not.toContain('representatives');
  });

  it('only ever calls the five fixed register hosts', async () => {
    const hosts = new Set<string>();
    const mock: typeof fetch = async (input) => {
      hosts.add(new URL(String(input)).host);
      return json({}, 404);
    };
    await queryRegisters(
      parseIdentifier('PL5260250995'),
      null,
      { CEIDG_API_TOKEN: 'x' },
      { fetchImpl: mock },
    );
    await queryRegisters(parseIdentifier('5493006MHB84DD0ZWV18'), null, {}, { fetchImpl: mock });
    const allowed = new Set([
      'wl-api.mf.gov.pl',
      'api-krs.ms.gov.pl',
      'ec.europa.eu',
      'api.gleif.org',
      'dane.biznes.gov.pl',
    ]);
    for (const host of hosts) expect(allowed.has(host)).toBe(true);
  });

  it('marks skipped registers as not connected without calling them', async () => {
    let viesCalled = false;
    const mock: typeof fetch = async (input) => {
      if (String(input).includes('vies')) viesCalled = true;
      return json({ result: { subject: null } });
    };
    const out = await queryRegisters(
      parseIdentifier('5260250995'),
      null,
      {},
      { fetchImpl: mock, skip: ['vies'] },
    );
    expect(viesCalled).toBe(false);
    expect(out.registers.find((r) => r.source === 'vies')?.status).toBe('not_connected');
  });

  it('survives upstream exceptions and malformed JSON', async () => {
    const mock: typeof fetch = async (input) => {
      if (String(input).includes('wl-api')) throw new Error('boom');
      return new Response('not json', { status: 200 });
    };
    const out = await queryRegisters(parseIdentifier('5260250995'), null, {}, { fetchImpl: mock });
    expect(out.registers.every((r) => r.status === 'error' || r.status === 'not_connected')).toBe(
      true,
    );
  });
});

describe('worker hardening', () => {
  it('rejects over-long and hostile input before any upstream call', async () => {
    let calls = 0;
    const app = createWorkerApp({
      fetchImpl: async () => {
        calls += 1;
        return json({});
      },
    });
    for (const q of ['A'.repeat(200), 'PL../../etc', 'http://evil.example', '5260250995%0d%0a']) {
      const res = await app.request(`http://localhost/api/lookup?q=${encodeURIComponent(q)}`);
      expect(res.status).toBe(400);
    }
    expect(calls).toBe(0);
  });

  it('does not echo the searched term back on invalid input', async () => {
    const app = createWorkerApp();
    const res = await app.request('http://localhost/api/lookup?q=SECRET-TERM-123');
    expect(await res.text()).not.toContain('SECRET-TERM-123');
  });

  it('allows only the production origin and localhost for CORS', async () => {
    const app = createWorkerApp();
    const evil = await app.request('http://localhost/api/health', {
      headers: { Origin: 'https://evil.example' },
    });
    expect(evil.headers.get('Access-Control-Allow-Origin')).toBeNull();
    const local = await app.request('http://localhost/api/health', {
      headers: { Origin: 'http://localhost:5173' },
    });
    expect(local.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:5173');
    const preflight = await app.request('http://localhost/api/lookup', { method: 'OPTIONS' });
    expect(preflight.status).toBe(204);
  });

  it('returns 404 JSON for unknown routes and never proxies', async () => {
    const app = createWorkerApp();
    const res = await app.request('http://localhost/api/proxy?url=http://169.254.169.254/');
    expect(res.status).toBe(404);
  });

  it('marks the lookup response as worker mode and not cacheable', async () => {
    const app = createWorkerApp({ fetchImpl: async () => json({}, 404) });
    const res = await app.request('http://localhost/api/lookup?q=5260250995');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(((await res.json()) as LookupResponse).mode).toBe('worker');
  });
});

describe('verdict edge cases', () => {
  const base = { checkedAt: '', sourceUrl: '', details: {} };
  const finding = (
    source: RegisterFinding['source'],
    status: RegisterFinding['status'],
  ): RegisterFinding => ({
    ...base,
    source,
    status,
    summary: 's',
  });

  it('ignores registers that are not connected', () => {
    expect(
      computeVerdict([finding('krs', 'ok'), finding('ceidg', 'not_connected')], null).verdict,
    ).toBe('clear');
  });

  it('is incomplete when every register failed', () => {
    expect(computeVerdict([finding('krs', 'error'), finding('vies', 'error')], null).verdict).toBe(
      'incomplete',
    );
  });

  it('is check when some registers failed but another confirmed', () => {
    expect(computeVerdict([finding('krs', 'ok'), finding('vies', 'error')], null).verdict).toBe(
      'check',
    );
  });

  it('stops on a danger finding such as a struck-off sole trader', () => {
    expect(computeVerdict([finding('ceidg', 'danger'), finding('krs', 'ok')], null).verdict).toBe(
      'stop',
    );
  });
});
