/*
 * Unit tests verifying Polish/English dictionary key and placeholder parity and support constants.
 */
import { describe, expect, it } from 'vitest';
import en from '../lang/en.json';
import pl from '../lang/pl.json';
import { BUYCOFFEE_URL, GITHUB_SPONSORS_URL, PATRONITE_URL } from '../src/lib/support';

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

describe('Verifirm i18n and support invariants', () => {
  it('keeps identical keys and placeholders in lang/pl.json and lang/en.json', () => {
    const plKeys = Object.keys(pl).sort();
    const enKeys = Object.keys(en).sort();
    expect(plKeys).toEqual(enKeys);
    for (const key of enKeys) {
      const plVal = pl[key as keyof typeof pl];
      const enVal = en[key as keyof typeof en];
      expect(plVal.trim().length).toBeGreaterThan(0);
      expect(enVal.trim().length).toBeGreaterThan(0);
      expect(placeholders(plVal)).toEqual(placeholders(enVal));
    }
  });

  it('configures GitHub Sponsors, Buy Coffee and PATRONITE_URL constant', () => {
    expect(GITHUB_SPONSORS_URL).toBe('https://github.com/sponsors/dawidolko');
    expect(BUYCOFFEE_URL).toBe('https://buycoffee.to/dawidolko');
    expect(typeof PATRONITE_URL).toBe('string');
  });
});
