/*
 * What the form says about a number while it is typed. A number that is still being typed is
 * never called wrong: the field counts its characters and turns to an error only when the number
 * has its full length, or when the reader leaves the field or asks for the check ("settled").
 * Pure functions, shared by the company number and the bank account.
 */
import {
  isValidRegon,
  parseIdentifier,
  parsePolishAccount,
  type ParsedAccount,
  type ParsedIdentifier,
} from './identifiers';

export type FieldState = 'empty' | 'typing' | 'valid' | 'length' | 'checksum';

export interface IdentifierStatus {
  state: FieldState;
  parsed: ParsedIdentifier | null;
  count: number;
  digitsOnly: boolean;
  hasChecksum: boolean;
}

export interface AccountStatus {
  state: FieldState;
  parsed: ParsedAccount | null;
  count: number;
}

function hasChecksum(parsed: ParsedIdentifier): boolean {
  if (parsed.kind === 'krs') return false;
  if (parsed.kind === 'eu_vat') return parsed.countryCode === 'PL';
  return parsed.kind !== 'unknown';
}

function reachesFullLength(parsed: ParsedIdentifier): boolean {
  const { kind, normalized } = parsed;
  if (kind === 'nip') return normalized.length === 10;
  if (kind === 'regon') return normalized.length === 9 || normalized.length === 14;
  if (kind === 'lei') return normalized.length === 20;
  if (kind === 'eu_vat') return parsed.countryCode === 'PL' && normalized.length === 12;
  return false;
}

function mayStillGrow(parsed: ParsedIdentifier, count: number): boolean {
  const { normalized } = parsed;
  if (parsed.kind === 'krs') return count <= 10;
  if (/^\d+$/.test(normalized)) {
    if (normalized.length < 10) return true;
    return normalized.length < 14 && isValidRegon(normalized.slice(0, 9));
  }
  return /^[A-Z0-9]+$/.test(normalized) && normalized.length < 20 && !reachesFullLength(parsed);
}

export function identifierStatus(raw: string, settled: boolean): IdentifierStatus {
  const parsed = raw.trim() ? parseIdentifier(raw) : null;
  if (!parsed || !parsed.normalized) {
    const state = raw.trim() ? (settled ? 'length' : 'typing') : 'empty';
    return { state, parsed: null, count: 0, digitsOnly: false, hasChecksum: false };
  }
  const digitsOnly = /^\d+$/.test(parsed.normalized);
  const count = digitsOnly ? raw.replace(/\D/g, '').length : parsed.normalized.length;
  const base = {
    parsed,
    count,
    digitsOnly,
    hasChecksum: hasChecksum(parsed),
  };
  if (parsed.valid) return { ...base, state: 'valid' };
  if (!settled && mayStillGrow(parsed, count)) return { ...base, state: 'typing' };
  return { ...base, state: reachesFullLength(parsed) ? 'checksum' : 'length' };
}

export function accountStatus(raw: string, settled: boolean): AccountStatus {
  const parsed = parsePolishAccount(raw);
  if (!parsed) return { state: 'empty', parsed: null, count: 0 };
  const count = parsed.nrb.length;
  const digits = /^\d*$/.test(parsed.nrb);
  if (parsed.valid) return { state: 'valid', parsed, count };
  if (digits && count === 26) return { state: 'checksum', parsed, count };
  if (!settled && count < 26 && /^(P|PL)?\d*$/.test(parsed.normalized))
    return { state: 'typing', parsed, count };
  return { state: 'length', parsed, count };
}

export function accountIsComparable(parsed: ParsedIdentifier | null): boolean {
  if (!parsed) return true;
  if (parsed.kind === 'eu_vat') return parsed.countryCode === 'PL';
  return parsed.kind !== 'lei';
}
