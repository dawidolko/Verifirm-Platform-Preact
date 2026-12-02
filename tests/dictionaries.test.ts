/*
 * Unit tests for the register data dictionaries: legal forms, VAT and entity statuses and
 * share capital read in Polish and English, with readable fallbacks for unknown values.
 */
import { describe, expect, it } from 'vitest';
import {
  entityStatusName,
  formatShareCapital,
  legalFormName,
  sentenceCase,
  vatStatusName,
} from '../src/lib/dictionaries';

const nbsp = (text: string | null) => text?.replace(/[\u00a0\u202f]/g, ' ') ?? null;

describe('register data dictionaries', () => {
  it('names KRS legal forms in both languages', () => {
    expect(legalFormName('SPÓŁKA AKCYJNA', 'pl')).toBe('Spółka akcyjna');
    expect(legalFormName('SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ', 'en')).toBe(
      'Limited liability company (sp. z o.o.)',
    );
    expect(legalFormName('KOŁO GOSPODYŃ WIEJSKICH', 'pl')).toBe('Koło gospodyń wiejskich');
    expect(legalFormName(null, 'pl')).toBeNull();
  });

  it('translates VAT and entity statuses', () => {
    expect(vatStatusName('Czynny', 'pl')).toBe('Czynny podatnik VAT');
    expect(vatStatusName('Zwolniony', 'en')).toBe('VAT-exempt taxpayer');
    expect(entityStatusName('ACTIVE', 'pl')).toBe('Aktywny');
    expect(entityStatusName('WYKRESLONY', 'en')).toBe('Business struck off');
    expect(entityStatusName('active', 'en')).toBe('Active');
  });

  it('formats share capital with the locale rules', () => {
    expect(nbsp(formatShareCapital('3937072437,00 PLN', 'pl'))).toBe('3 937 072 437,00 zł');
    expect(nbsp(formatShareCapital('5000.00 PLN', 'en'))).toBe('PLN 5,000.00');
    expect(formatShareCapital('około 5 tys.', 'pl')).toBe('około 5 tys.');
  });

  it('keeps mixed-case text as it is', () => {
    expect(sentenceCase('Fundacja Rodzinna')).toBe('Fundacja Rodzinna');
    expect(sentenceCase('FUNDACJA RODZINNA')).toBe('Fundacja rodzinna');
  });
});
