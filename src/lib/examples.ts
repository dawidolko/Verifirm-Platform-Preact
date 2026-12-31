/*
 * Illustrative example verdicts shown on the Examples page. They are scenarios, never real
 * companies: every case is labelled "Example" and carries no real identifier.
 */
import type { RegisterKey, RegisterStatus, VerdictLevel } from '../../worker/src/types';

export interface ExampleCase {
  id: string;
  level: VerdictLevel;
  findings: Partial<Record<RegisterKey, RegisterStatus>>;
}

export const LEVELS: readonly VerdictLevel[] = ['clear', 'check', 'stop', 'incomplete'];

export const EXAMPLE_CASES: readonly ExampleCase[] = [
  { id: 'activeCompany', level: 'clear', findings: { krs: 'ok', vat_whitelist: 'ok', vies: 'ok' } },
  { id: 'accountMismatch', level: 'stop', findings: { krs: 'ok', vat_whitelist: 'ok' } },
  { id: 'vatExempt', level: 'check', findings: { krs: 'ok', vat_whitelist: 'warning' } },
  {
    id: 'notVatRegistered',
    level: 'check',
    findings: { vat_whitelist: 'warning', vies: 'warning' },
  },
  { id: 'euSupplier', level: 'clear', findings: { vies: 'ok' } },
  { id: 'euInvalid', level: 'check', findings: { vies: 'warning' } },
  { id: 'leiActive', level: 'clear', findings: { gleif: 'ok' } },
  { id: 'leiInactive', level: 'check', findings: { gleif: 'warning' } },
  { id: 'krsNotFound', level: 'incomplete', findings: { krs: 'not_found' } },
  { id: 'registerDown', level: 'check', findings: { krs: 'ok', vat_whitelist: 'error' } },
  { id: 'allDown', level: 'incomplete', findings: { krs: 'error', vat_whitelist: 'error' } },
  { id: 'badChecksum', level: 'incomplete', findings: {} },
];
