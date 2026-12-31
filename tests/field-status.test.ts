/*
 * Unit tests for the messages of the form fields: a number that is still being typed is never
 * called wrong, a full number with a bad check digit is, and a settled field always gets a reason.
 */
import { describe, expect, it } from 'vitest';
import { accountIsComparable, accountStatus, identifierStatus } from '../src/lib/field-status';
import { parseIdentifier } from '../src/lib/identifiers';

const NIP = '5260250995';
const REGON14 = '12345678512347';
const LEI = '5493006MHB84DD0ZWV18';
const ACCOUNT = 'PL58103015080000000503131332';

function statesWhileTyping(value: string): string[] {
  return [...value].map((_, index) => identifierStatus(value.slice(0, index + 1), false).state);
}

describe('company number field', () => {
  it('never shows an error while a good number is typed', () => {
    for (const value of [
      NIP,
      REGON14,
      LEI,
      'KRS 0000010681',
      'PL5260250995',
      'NIP 526-025-09-95',
    ]) {
      const states = statesWhileTyping(value);
      expect(states).not.toContain('checksum');
      expect(states).not.toContain('length');
      expect(states.at(-1)).toBe('valid');
    }
  });

  it('calls a full number with a bad check digit wrong at once', () => {
    expect(identifierStatus('5260250996', false).state).toBe('checksum');
    expect(identifierStatus('PL5260250996', false).state).toBe('checksum');
    expect(identifierStatus('5493006MHB84DD0ZWV19', false).state).toBe('checksum');
    expect(identifierStatus('012100785', true).state).toBe('checksum');
  });

  it('counts the characters and explains a short or long number once settled', () => {
    expect(identifierStatus('52602', false)).toMatchObject({
      state: 'typing',
      count: 5,
      digitsOnly: true,
    });
    expect(identifierStatus('52602', true).state).toBe('length');
    expect(identifierStatus('526025099512345', false).state).toBe('length');
    expect(identifierStatus('  ', true).state).toBe('empty');
  });

  it('refuses characters that no number contains at once', () => {
    for (const raw of ['?', '52602?', 'żółw']) {
      expect(identifierStatus(raw, false).state).toBe('length');
    }
  });

  it('does not claim a checksum for numbers that have none', () => {
    expect(identifierStatus('0000010681', false)).toMatchObject({
      state: 'valid',
      hasChecksum: false,
    });
    expect(identifierStatus('DE123456789', false).hasChecksum).toBe(false);
    expect(identifierStatus(NIP, false).hasChecksum).toBe(true);
    expect(identifierStatus('PL5260250995', false).hasChecksum).toBe(true);
  });
});

describe('bank account field', () => {
  it('waits for 26 digits before it judges', () => {
    const states = [...ACCOUNT].map(
      (_, index) => accountStatus(ACCOUNT.slice(0, index + 1), false).state,
    );
    expect(new Set(states.slice(0, -1))).toEqual(new Set(['typing']));
    expect(states.at(-1)).toBe('valid');
    expect(accountStatus('61109010140000071219812875', false).state).toBe('checksum');
  });

  it('names a wrong length once settled and accepts an empty field', () => {
    expect(accountStatus('6110901014', true)).toMatchObject({ state: 'length', count: 10 });
    expect(accountStatus('611090101400000712198128741', false).state).toBe('length');
    expect(accountStatus('', true).state).toBe('empty');
  });

  it('knows which numbers the white list can compare an account for', () => {
    expect(accountIsComparable(null)).toBe(true);
    expect(accountIsComparable(parseIdentifier(NIP))).toBe(true);
    expect(accountIsComparable(parseIdentifier('PL5260250995'))).toBe(true);
    expect(accountIsComparable(parseIdentifier('DE123456789'))).toBe(false);
    expect(accountIsComparable(parseIdentifier(LEI))).toBe(false);
  });
});
