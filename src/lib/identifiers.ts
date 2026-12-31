/*
 * Pure identifier detection and official checksum validation for Polish NIP, KRS, REGON,
 * EU VAT numbers, global LEI codes (ISO 17442) and Polish NRB/IBAN bank account numbers.
 * Ten digits that start with 00 are a KRS number: a NIP starts with a tax office code of 101 or
 * more, and KRS numbers have passed 0001000000.
 */

export type IdentifierKind = 'nip' | 'krs' | 'regon' | 'eu_vat' | 'lei' | 'unknown';

export interface ParsedIdentifier {
  kind: IdentifierKind;
  normalized: string;
  valid: boolean;
  countryCode?: string;
  vatNumber?: string;
}

export interface ParsedAccount {
  normalized: string;
  nrb: string;
  valid: boolean;
}

const EU_COUNTRIES = new Set([
  'AT',
  'BE',
  'BG',
  'CY',
  'CZ',
  'DE',
  'DK',
  'EE',
  'EL',
  'ES',
  'FI',
  'FR',
  'HR',
  'HU',
  'IE',
  'IT',
  'LT',
  'LU',
  'LV',
  'MT',
  'NL',
  'PL',
  'PT',
  'RO',
  'SE',
  'SI',
  'SK',
  'XI',
]);

export function mod97(digits: string): number {
  let remainder = 0;
  for (let i = 0; i < digits.length; i += 1) {
    remainder = (remainder * 10 + (digits.charCodeAt(i) - 48)) % 97;
  }
  return remainder;
}

export function isValidNip(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 10 || /^0+$/.test(digits)) return false;
  const weights = [6, 5, 7, 2, 3, 4, 5, 6, 7];
  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    sum += Number(digits[i]) * weights[i];
  }
  const control = sum % 11;
  return control !== 10 && control === Number(digits[9]);
}

export function isValidRegon(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 9) {
    const weights = [8, 9, 2, 3, 4, 5, 6, 7];
    let sum = 0;
    for (let i = 0; i < 8; i += 1) {
      sum += Number(digits[i]) * weights[i];
    }
    const control = sum % 11 === 10 ? 0 : sum % 11;
    return control === Number(digits[8]);
  }
  if (digits.length === 14) {
    if (!isValidRegon(digits.slice(0, 9))) return false;
    const weights = [2, 4, 8, 5, 0, 9, 7, 3, 6, 1, 2, 4, 8];
    let sum = 0;
    for (let i = 0; i < 13; i += 1) {
      sum += Number(digits[i]) * weights[i];
    }
    const control = sum % 11 === 10 ? 0 : sum % 11;
    return control === Number(digits[13]);
  }
  return false;
}

export function isValidLei(raw: string): boolean {
  const clean = raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (!/^[A-Z0-9]{18}[0-9]{2}$/.test(clean)) return false;
  let expanded = '';
  for (const ch of clean) {
    const code = ch.charCodeAt(0);
    expanded += code >= 65 && code <= 90 ? String(code - 55) : ch;
  }
  return mod97(expanded) === 1;
}

export function parsePolishAccount(raw: string): ParsedAccount | null {
  const clean = raw.replace(/[\s-]/g, '').toUpperCase();
  if (!clean) return null;
  let iban = clean;
  if (/^\d{26}$/.test(clean)) {
    iban = `PL${clean}`;
  }
  if (!/^PL\d{26}$/.test(iban)) {
    return { normalized: clean, nrb: clean.replace(/^PL/, ''), valid: false };
  }
  const rearranged = `${iban.slice(4)}2521${iban.slice(2, 4)}`;
  return {
    normalized: iban,
    nrb: iban.slice(2),
    valid: mod97(rearranged) === 1,
  };
}

export function parseIdentifier(raw: string): ParsedIdentifier {
  const trimmed = raw.trim().toUpperCase();
  const compact = trimmed.replace(/[\s.-]/g, '');
  if (!compact) return { kind: 'unknown', normalized: '', valid: false };

  if (compact.startsWith('KRS')) {
    const digits = compact.slice(3).replace(/\D/g, '');
    const padded = digits.padStart(10, '0');
    return {
      kind: 'krs',
      normalized: padded,
      valid: /^\d{10}$/.test(padded) && Number(padded) > 0,
    };
  }

  if (compact.startsWith('NIP')) {
    const digits = compact.slice(3).replace(/\D/g, '');
    return { kind: 'nip', normalized: digits, valid: isValidNip(digits) };
  }

  if (compact.startsWith('REGON')) {
    const digits = compact.slice(5).replace(/\D/g, '');
    return { kind: 'regon', normalized: digits, valid: isValidRegon(digits) };
  }

  if (compact.startsWith('LEI')) {
    const code = compact.slice(3);
    return { kind: 'lei', normalized: code, valid: isValidLei(code) };
  }

  if (/^[A-Z0-9]{18}[0-9]{2}$/.test(compact) && /[A-Z]/.test(compact)) {
    return { kind: 'lei', normalized: compact, valid: isValidLei(compact) };
  }

  const euMatch = /^([A-Z]{2})([A-Z0-9]{2,12})$/.exec(compact);
  if (euMatch && EU_COUNTRIES.has(euMatch[1])) {
    const countryCode = euMatch[1];
    const vatNumber = euMatch[2];
    const valid = countryCode === 'PL' ? isValidNip(vatNumber) : vatNumber.length >= 4;
    return {
      kind: 'eu_vat',
      normalized: `${countryCode}${vatNumber}`,
      valid,
      countryCode,
      vatNumber,
    };
  }

  if (/^\d{9}$/.test(compact) || /^\d{14}$/.test(compact)) {
    return { kind: 'regon', normalized: compact, valid: isValidRegon(compact) };
  }

  if (/^\d{10}$/.test(compact)) {
    if (compact.startsWith('00')) {
      return { kind: 'krs', normalized: compact, valid: Number(compact) > 0 };
    }
    return { kind: 'nip', normalized: compact, valid: isValidNip(compact) };
  }

  return { kind: 'unknown', normalized: compact, valid: false };
}
