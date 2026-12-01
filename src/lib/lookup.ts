/*
 * Lookup orchestration for the browser: calls the Worker API when WORKER_URL is set, otherwise
 * queries the registers that allow direct browser calls (VAT white list, KRS, GLEIF) and
 * marks the rest as needing the Worker. No query is stored anywhere.
 */
import type { LookupResponse } from '../../worker/src/types';
import { BROWSER_SKIPPED_REGISTERS, WORKER_URL } from './config';
import { parseIdentifier, parsePolishAccount } from './identifiers';

export type LookupErrorCode = 'invalid' | 'rate_limited' | 'network';

export class LookupError extends Error {
  readonly code: LookupErrorCode;

  constructor(code: LookupErrorCode) {
    super(code);
    this.code = code;
  }
}

export function isWorkerConnected(): boolean {
  return WORKER_URL.length > 0;
}

async function lookupViaWorker(
  normalized: string,
  nrb: string | null,
  signal?: AbortSignal,
): Promise<LookupResponse> {
  const url = new URL(`${WORKER_URL}/api/lookup`);
  url.searchParams.set('q', normalized);
  if (nrb) url.searchParams.set('account', nrb);
  const response = await fetch(url.href, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (response.status === 429) throw new LookupError('rate_limited');
  if (response.status === 400) throw new LookupError('invalid');
  if (!response.ok) throw new LookupError('network');
  return (await response.json()) as LookupResponse;
}

async function lookupDirect(
  normalized: string,
  rawAccount: string,
  signal?: AbortSignal,
): Promise<LookupResponse> {
  const { queryRegisters } = await import('../../worker/src/registers');
  const { computeVerdict } = await import('../../worker/src/verdict');
  const identifier = parseIdentifier(normalized);
  const account = rawAccount.trim() ? parsePolishAccount(rawAccount) : null;
  const fetchWithSignal: typeof fetch = (input, init) => {
    const signals = [init?.signal, signal].filter((item): item is AbortSignal => Boolean(item));
    return fetch(input, {
      ...init,
      signal: signals.length > 0 ? AbortSignal.any(signals) : undefined,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
  };
  const { company, registers, timeline } = await queryRegisters(
    identifier,
    account,
    {},
    {
      fetchImpl: fetchWithSignal,
      skip: BROWSER_SKIPPED_REGISTERS,
    },
  );
  const { verdict, reasons } = computeVerdict(registers, company.bankAccountVerified);
  return {
    checkedAt: new Date().toISOString(),
    mode: 'direct',
    identifier: {
      kind: identifier.kind,
      normalized: identifier.normalized,
      valid: identifier.valid,
    },
    verdict,
    reasons,
    company,
    registers,
    timeline,
  };
}

export async function runLookup(
  rawQuery: string,
  rawAccount: string,
  signal?: AbortSignal,
): Promise<LookupResponse> {
  const identifier = parseIdentifier(rawQuery);
  const account = rawAccount.trim() ? parsePolishAccount(rawAccount) : null;
  if (!identifier.valid || (account && !account.valid)) throw new LookupError('invalid');
  try {
    if (isWorkerConnected()) {
      return await lookupViaWorker(identifier.normalized, account ? account.nrb : null, signal);
    }
    return await lookupDirect(identifier.normalized, rawAccount, signal);
  } catch (error) {
    if (error instanceof LookupError) throw error;
    throw new LookupError('network');
  }
}
