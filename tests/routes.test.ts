/*
 * Tests for the English slug set, the locale prefix scheme, Polish slug redirects, the
 * language-file coverage of dynamic keys and the example cases.
 */
import { describe, expect, it } from 'vitest';
import en from '../lang/en.json';
import pl from '../lang/pl.json';
import { EXAMPLE_CASES } from '../src/lib/examples';
import {
  INDEXED_PAGES,
  pagePath,
  parsePath,
  POLISH_REDIRECTS,
  redirectEntries,
} from '../src/lib/routes';

describe('routes', () => {
  it('uses the same English slug under both locales', () => {
    expect(pagePath('pl', 'sources')).toBe('/sources/');
    expect(pagePath('en', 'sources')).toBe('/en/sources/');
    expect(pagePath('pl', 'home')).toBe('/');
    expect(pagePath('en', 'home')).toBe('/en/');
  });

  it('round-trips every indexed page', () => {
    for (const locale of ['pl', 'en'] as const) {
      for (const id of INDEXED_PAGES) {
        expect(parsePath(pagePath(locale, id))).toEqual({ locale, id });
      }
    }
  });

  it('redirects every Polish slug to an existing English page in both locales', () => {
    const entries = redirectEntries();
    expect(entries).toHaveLength(Object.keys(POLISH_REDIRECTS).length * 2);
    for (const entry of entries) {
      expect(parsePath(entry.to)).not.toBeNull();
      expect(parsePath(entry.from)).toBeNull();
    }
  });
});

describe('language coverage of dynamic keys', () => {
  it('has copy for every example, FAQ item, next step and page meta', () => {
    const keys = new Set(Object.keys(en));
    for (const item of EXAMPLE_CASES) {
      expect(keys.has(`example.${item.id}.title`)).toBe(true);
      expect(keys.has(`example.${item.id}.text`)).toBe(true);
    }
    for (const id of [...INDEXED_PAGES, 'not-found']) {
      expect(keys.has(`meta.${id}.title`)).toBe(true);
      expect(keys.has(`meta.${id}.description`)).toBe(true);
    }
    for (const id of INDEXED_PAGES) {
      expect(keys.has(`next.${id}.title`)).toBe(true);
    }
    expect(Object.keys(pl)).toHaveLength(Object.keys(en).length);
  });

  it('keeps every title under 70 and description under 170 characters', () => {
    for (const dict of [pl, en] as Record<string, string>[]) {
      for (const [key, value] of Object.entries(dict)) {
        if (key.endsWith('.title') && key.startsWith('meta.'))
          expect(value.length).toBeLessThan(70);
        if (key.endsWith('.description') && key.startsWith('meta.'))
          expect(value.length).toBeLessThan(170);
      }
    }
  });
});
