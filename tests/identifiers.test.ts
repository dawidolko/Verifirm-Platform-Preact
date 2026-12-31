/*
 * Unit tests for Polish NIP, KRS, REGON, EU VAT, ISO 17442 LEI and Polish NRB/IBAN
 * bank account detection and checksum validation.
 */
import { describe, expect, it } from 'vitest';
import {
  isValidLei,
  isValidNip,
  isValidRegon,
  parseIdentifier,
  parsePolishAccount,
} from '../src/lib/identifiers';

describe('identifier validation', () => {
  it('validates official Polish NIP checksums and rejects tampered digits', () => {
    expect(isValidNip('5260250995')).toBe(true);
    expect(isValidNip('526-025-09-95')).toBe(true);
    expect(isValidNip('5260250996')).toBe(false);
    expect(isValidNip('12345')).toBe(false);
  });

  it('validates 9-digit and 14-digit Polish REGON numbers', () => {
    expect(isValidRegon('012100784')).toBe(true);
    expect(isValidRegon('012100785')).toBe(false);
    expect(isValidRegon('12345678512347')).toBe(true);
    expect(isValidRegon('12345678512340')).toBe(false);
  });

  it('validates ISO 17442 LEI codes with MOD 97-10', () => {
    expect(isValidLei('5493006MHB84DD0ZWV18')).toBe(true);
    expect(isValidLei('5493006MHB84DD0ZWV19')).toBe(false);
  });

  it('validates Polish 26-digit NRB and PL-prefixed IBAN bank accounts', () => {
    const valid = parsePolishAccount('PL61109010140000071219812874');
    expect(valid).toEqual({
      normalized: 'PL61109010140000071219812874',
      nrb: '61109010140000071219812874',
      valid: true,
    });
    const withoutPrefix = parsePolishAccount('61 1090 1014 0000 0712 1981 2874');
    expect(withoutPrefix?.valid).toBe(true);
    expect(parsePolishAccount('61109010140000071219812875')?.valid).toBe(false);
  });

  it('auto-detects NIP, KRS, REGON, EU VAT and LEI formats', () => {
    expect(parseIdentifier('526-025-09-95')).toMatchObject({ kind: 'nip', valid: true });
    expect(parseIdentifier('KRS 28860')).toMatchObject({
      kind: 'krs',
      normalized: '0000028860',
      valid: true,
    });
    expect(parseIdentifier('012100784')).toMatchObject({ kind: 'regon', valid: true });
    expect(parseIdentifier('PL5260250995')).toMatchObject({
      kind: 'eu_vat',
      countryCode: 'PL',
      vatNumber: '5260250995',
      valid: true,
    });
    expect(parseIdentifier('DE123456789')).toMatchObject({
      kind: 'eu_vat',
      countryCode: 'DE',
      valid: true,
    });
    expect(parseIdentifier('5493006MHB84DD0ZWV18')).toMatchObject({ kind: 'lei', valid: true });
  });
});

describe('identifier edge cases', () => {
  it('reads ten digits that start with 00 as a KRS number, also above 0001000000', () => {
    for (const raw of ['0000010681', '0001000001', '0001234567']) {
      expect(parseIdentifier(raw)).toEqual({ kind: 'krs', normalized: raw, valid: true });
    }
    expect(parseIdentifier('1010000001').kind).toBe('nip');
  });

  it('rejects hostile and malformed input without throwing', () => {
    for (const raw of ['', '   ', 'PL../../x', "'; DROP TABLE", 'A'.repeat(500), '0000000000']) {
      expect(parseIdentifier(raw).valid).toBe(false);
    }
  });

  it('accepts the sample account used in the hero example', () => {
    expect(parsePolishAccount('PL58103015080000000503131332')?.valid).toBe(true);
  });
});
