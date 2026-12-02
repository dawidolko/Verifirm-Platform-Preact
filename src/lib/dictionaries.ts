/*
 * Dictionaries for register data shown on the company card. Registers answer in Polish
 * capitals or English codes; these helpers turn legal forms, VAT statuses, entity statuses
 * and share capital into readable text in the page language. Unknown values fall back to
 * the register's own wording in sentence case, never to an empty cell.
 */
import { t, type Locale, type MessageKey } from './i18n';

const LEGAL_FORMS: Record<string, MessageKey> = {
  'SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ': 'legalForm.llc',
  'SPÓŁKA AKCYJNA': 'legalForm.jsc',
  'PROSTA SPÓŁKA AKCYJNA': 'legalForm.psa',
  'SPÓŁKA JAWNA': 'legalForm.general',
  'SPÓŁKA KOMANDYTOWA': 'legalForm.limited',
  'SPÓŁKA KOMANDYTOWO-AKCYJNA': 'legalForm.limitedJointStock',
  'SPÓŁKA PARTNERSKA': 'legalForm.professional',
  'SPÓŁKA EUROPEJSKA': 'legalForm.european',
  STOWARZYSZENIE: 'legalForm.association',
  FUNDACJA: 'legalForm.foundation',
  SPÓŁDZIELNIA: 'legalForm.cooperative',
  'PRZEDSIĘBIORSTWO PAŃSTWOWE': 'legalForm.stateEnterprise',
  'ODDZIAŁ ZAGRANICZNEGO PRZEDSIĘBIORCY': 'legalForm.foreignBranch',
  'INSTYTUT BADAWCZY': 'legalForm.researchInstitute',
  'ZWIĄZEK ZAWODOWY': 'legalForm.tradeUnion',
  'TOWARZYSTWO UBEZPIECZEŃ WZAJEMNYCH': 'legalForm.mutualInsurance',
};

const VAT_STATUSES: Record<string, MessageKey> = {
  Czynny: 'vatStatus.Czynny',
  Zwolniony: 'vatStatus.Zwolniony',
  Niezarejestrowany: 'vatStatus.Niezarejestrowany',
};

const ENTITY_STATUSES: Record<string, MessageKey> = {
  active: 'entity.active',
  ACTIVE: 'entity.active',
  AKTYWNY: 'entity.active',
  INACTIVE: 'entity.inactive',
  ZAWIESZONY: 'entity.suspended',
  WYKRESLONY: 'entity.struckOff',
};

/** "SPÓŁKA JAWNA" -> "Spółka jawna"; keeps mixed-case input as it is. */
export function sentenceCase(value: string): string {
  if (value !== value.toLocaleUpperCase('pl-PL')) return value;
  const lower = value.toLocaleLowerCase('pl-PL');
  return lower.charAt(0).toLocaleUpperCase('pl-PL') + lower.slice(1);
}

export function legalFormName(value: string | null, locale: Locale): string | null {
  if (!value) return null;
  const key = LEGAL_FORMS[value.trim().toLocaleUpperCase('pl-PL')];
  return key ? t(locale, key) : sentenceCase(value.trim());
}

export function vatStatusName(value: string | null, locale: Locale): string | null {
  if (!value) return null;
  const key = VAT_STATUSES[value.trim()];
  return key ? t(locale, key) : sentenceCase(value.trim());
}

export function entityStatusName(value: string | null, locale: Locale): string | null {
  if (!value) return null;
  const key = ENTITY_STATUSES[value.trim()];
  return key ? t(locale, key) : sentenceCase(value.trim());
}

/** "3937072437,00 PLN" -> "3 937 072 437,00 zł" (pl) or "PLN 3,937,072,437.00" (en). */
export function formatShareCapital(value: string | null, locale: Locale): string | null {
  if (!value) return null;
  const match = /^([\d\s.,]+)\s*([A-Z]{3})?$/.exec(value.trim());
  if (!match) return value;
  const digits = match[1].replace(/\s/g, '');
  const normalised = digits.includes(',') ? digits.replace(/\./g, '').replace(',', '.') : digits;
  const amount = Number(normalised);
  if (!Number.isFinite(amount)) return value;
  const currency = match[2] ?? 'PLN';
  return new Intl.NumberFormat(locale === 'pl' ? 'pl-PL' : 'en-GB', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
