/*
 * Tests for the KRS row and the verdict when the reader types a NIP: the white list gives the KRS
 * number, KRS is asked by it, and "all clear" never stands next to a missing entry. A payer
 * without a KRS number, such as a sole trader, gets "does not apply" instead of "not found".
 */
import { describe, expect, it } from 'vitest';
import { parseIdentifier } from '../src/lib/identifiers';
import { queryRegisters } from '../worker/src/registers';
import type { RegisterFinding, VerdictLevel } from '../worker/src/types';
import { computeVerdict } from '../worker/src/verdict';

const KRS = '0000010681';
const ENTRY = { odpis: { dane: { dzial1: { danePodmiotu: { nazwa: 'EXAMPLE TEST SA' } } } } };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

async function check(
  typed: string,
  subject: Record<string, unknown> | null,
  krsAnswer: () => Response,
): Promise<{
  asked: string[];
  krs: RegisterFinding | undefined;
  verdict: VerdictLevel;
  reasons: string[];
}> {
  const asked: string[] = [];
  const mock: typeof fetch = async (input) => {
    const url = String(input);
    asked.push(url);
    if (url.includes('wl-api')) return json({ result: { subject } });
    if (url.includes('api-krs')) return krsAnswer();
    return json({}, 404);
  };
  const out = await queryRegisters(parseIdentifier(typed), null, {
    fetchImpl: mock,
    skip: ['vies'],
  });
  return {
    asked,
    krs: out.registers.find((item) => item.source === 'krs'),
    ...computeVerdict(out.registers, out.company.bankAccountVerified),
  };
}

const COMPANY = { name: 'EXAMPLE TEST SA', nip: '5260250995', krs: KRS, statusVat: 'Czynny' };
const SOLE_TRADER = { name: 'EXAMPLE TRADER', nip: '5260250995', krs: null, statusVat: 'Czynny' };

describe('KRS after a NIP lookup', () => {
  it('asks KRS by the number from the white list and is clear when both confirm', async () => {
    const result = await check('5260250995', COMPANY, () => json(ENTRY));
    expect(result.asked.some((url) => url.includes(`/OdpisAktualny/${KRS}?`))).toBe(true);
    expect(result.krs?.status).toBe('ok');
    expect(result.verdict).toBe('clear');
  });

  it('is at most "check" when KRS has no entry for the number from the white list', async () => {
    const result = await check('5260250995', COMPANY, () => json({}, 404));
    expect(result.krs).toMatchObject({ status: 'not_found', summary: 'krs_number_unknown' });
    expect(result.verdict).toBe('check');
    expect(result.reasons).toContain('krs:krs_number_unknown');
  });

  it('keeps the missing entry among the reasons when the white list warns too', async () => {
    const result = await check('5260250995', { ...COMPANY, statusVat: 'Zwolniony' }, () =>
      json({}, 404),
    );
    expect(result.verdict).toBe('check');
    expect(result.reasons).toEqual(['krs:krs_number_unknown', 'vat_whitelist:Zwolniony']);
  });

  it('is "check" when KRS does not answer', async () => {
    const result = await check('5260250995', COMPANY, () => json({}, 503));
    expect(result.krs?.status).toBe('error');
    expect(result.verdict).toBe('check');
  });

  it('says KRS does not apply to a payer without a KRS number', async () => {
    const result = await check('5260250995', SOLE_TRADER, () => json({}, 404));
    expect(result.asked.some((url) => url.includes('api-krs'))).toBe(false);
    expect(result.krs).toMatchObject({ status: 'not_applicable', summary: 'no_krs_number' });
    expect(result.verdict).toBe('clear');
  });

  it('claims nothing about KRS when the white list does not know the NIP', async () => {
    const result = await check('5260250995', null, () => json({}, 404));
    expect(result.krs).toBeUndefined();
    expect(result.verdict).toBe('check');
  });

  it('stays without confirmation when the typed KRS number has no entry', async () => {
    const result = await check(KRS, null, () => json({}, 404));
    expect(result.krs).toMatchObject({ status: 'not_found', summary: 'not_found' });
    expect(result.verdict).toBe('incomplete');
  });
});

describe('verdict rules', () => {
  it('never says clear next to a register without an entry', () => {
    const item = (
      source: RegisterFinding['source'],
      status: RegisterFinding['status'],
    ): RegisterFinding => ({
      source,
      status,
      summary: 'found',
      sourceUrl: '',
      checkedAt: '',
      details: {},
    });
    for (const verified of [true, null]) {
      const { verdict } = computeVerdict(
        [item('krs', 'not_found'), item('vat_whitelist', 'ok')],
        verified,
      );
      expect(verdict).toBe('check');
    }
  });
});
