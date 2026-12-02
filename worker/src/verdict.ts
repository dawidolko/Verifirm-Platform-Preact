/*
 * Pure trust-check verdict calculator for Verifirm.
 * Combines register findings into one of four transparent states: clear, check, stop or incomplete.
 * A register left for the reader to open (status "manual") never counts against a company.
 */
import type { RegisterFinding, VerdictLevel } from './types';

export interface VerdictResult {
  verdict: VerdictLevel;
  reasons: string[];
}

export function computeVerdict(
  registers: readonly RegisterFinding[],
  bankAccountVerified: boolean | null,
): VerdictResult {
  const reasons: string[] = [];

  if (bankAccountVerified === false) {
    reasons.push('bank_account_not_on_whitelist');
    return { verdict: 'stop', reasons };
  }

  const dangers = registers.filter((item) => item.status === 'danger');
  if (dangers.length > 0) {
    for (const item of dangers) {
      reasons.push(`${item.source}:${item.summary}`);
    }
    return { verdict: 'stop', reasons };
  }

  const okFindings = registers.filter((item) => item.status === 'ok');
  const warnings = registers.filter((item) => item.status === 'warning');
  const errors = registers.filter((item) => item.status === 'error');

  if (warnings.length > 0) {
    for (const item of warnings) {
      reasons.push(`${item.source}:${item.summary}`);
    }
    return { verdict: 'check', reasons };
  }

  if (okFindings.length === 0) {
    for (const item of errors) {
      reasons.push(`${item.source}:${item.summary}`);
    }
    if (reasons.length === 0) reasons.push('no_matching_record');
    return { verdict: 'incomplete', reasons };
  }

  if (errors.length > 0) {
    for (const item of errors) {
      reasons.push(`${item.source}:${item.summary}`);
    }
    return { verdict: 'check', reasons };
  }

  if (bankAccountVerified === true) {
    reasons.push('bank_account_verified');
  }
  return { verdict: 'clear', reasons };
}
