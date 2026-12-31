/*
 * Shared TypeScript contracts for Verifirm register checks and verdicts.
 * Used by the Hono Worker and by the browser when it queries open registers directly.
 */
import type { IdentifierKind } from '../../src/lib/identifiers';

export type RegisterKey = 'krs' | 'vat_whitelist' | 'vies' | 'gleif';
export type RegisterStatus =
  'ok' | 'warning' | 'danger' | 'not_found' | 'not_applicable' | 'manual' | 'error';
export type VerdictLevel = 'clear' | 'check' | 'stop' | 'incomplete';

export interface RegisterFinding {
  source: RegisterKey;
  status: RegisterStatus;
  summary: string;
  sourceUrl: string;
  checkedAt: string;
  details: Record<string, string | number | boolean | null>;
}

export interface CompanyTimelineEvent {
  date: string;
  source: RegisterKey;
  label: string;
}

export interface CompanySummary {
  name: string | null;
  legalForm: string | null;
  status: string | null;
  nip: string | null;
  krs: string | null;
  regon: string | null;
  lei: string | null;
  address: string | null;
  vatStatus: string | null;
  bankAccountVerified: boolean | null;
  shareCapital: string | null;
}

export interface LookupResponse {
  checkedAt: string;
  mode: 'worker' | 'direct';
  identifier: {
    kind: IdentifierKind;
    normalized: string;
    valid: boolean;
  };
  verdict: VerdictLevel;
  reasons: string[];
  company: CompanySummary;
  registers: RegisterFinding[];
  timeline: CompanyTimelineEvent[];
}
