/*
 * Hono Cloudflare Worker API for Verifirm.
 * Queries official public business registers with strict input validation, a fixed set of
 * upstream hosts (no open proxy), per-client rate limiting, an origin allow list for CORS and
 * no logging of search terms or personal data.
 */
import { Hono } from 'hono';
import { parseIdentifier, parsePolishAccount } from '../../src/lib/identifiers';
import { queryRegisters, type RegisterEnv } from './registers';
import type { LookupResponse } from './types';
import { computeVerdict } from './verdict';

export interface WorkerBindings extends RegisterEnv {
  ALLOWED_ORIGIN?: string;
}

export interface WorkerOptions {
  fetchImpl?: typeof fetch;
  rateLimitPerMinute?: number;
}

const PRODUCTION_ORIGIN = 'https://verifirm.dawidolko.pl';
const MAX_QUERY_LENGTH = 40;
const MAX_ACCOUNT_LENGTH = 40;
const MAX_TRACKED_CLIENTS = 5_000;

function isAllowedOrigin(origin: string | undefined, configured?: string): string | null {
  if (!origin) return null;
  if (configured && origin === configured) return origin;
  if (origin === PRODUCTION_ORIGIN) return origin;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
  return null;
}

export function createWorkerApp(options: WorkerOptions = {}) {
  const app = new Hono<{ Bindings: WorkerBindings }>();
  const hits = new Map<string, number[]>();
  const limit = options.rateLimitPerMinute ?? 30;
  const fetchImpl = options.fetchImpl ?? fetch;

  function takeSlot(client: string, now: number): boolean {
    if (hits.size > MAX_TRACKED_CLIENTS) {
      for (const [key, stamps] of hits) {
        if (stamps.every((stamp) => now - stamp >= 60_000)) hits.delete(key);
      }
      if (hits.size > MAX_TRACKED_CLIENTS) hits.clear();
    }
    const recent = (hits.get(client) ?? []).filter((stamp) => now - stamp < 60_000);
    if (recent.length >= limit) {
      hits.set(client, recent);
      return false;
    }
    recent.push(now);
    hits.set(client, recent);
    return true;
  }

  app.use('/api/*', async (c, next) => {
    const allowed = isAllowedOrigin(c.req.header('Origin'), c.env?.ALLOWED_ORIGIN);
    if (allowed) {
      c.header('Access-Control-Allow-Origin', allowed);
      c.header('Vary', 'Origin');
    }
    c.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
    c.header('Cache-Control', 'no-store');
    c.header('X-Content-Type-Options', 'nosniff');
    if (c.req.method === 'OPTIONS') {
      return c.body(null, 204);
    }
    return next();
  });

  app.get('/api/health', (c) => {
    return c.json({
      status: 'ok',
      sources: {
        krs: true,
        vat_whitelist: true,
        vies: true,
        gleif: true,
        ceidg: Boolean(c.env?.CEIDG_API_TOKEN),
      },
    });
  });

  app.get('/api/lookup', async (c) => {
    const client = c.req.header('CF-Connecting-IP') ?? 'unknown';
    if (!takeSlot(client, Date.now())) {
      c.header('Retry-After', '60');
      return c.json({ error: 'rate_limited' }, 429);
    }

    const rawQuery = c.req.query('q') ?? '';
    const rawAccount = c.req.query('account') ?? '';
    if (rawQuery.length > MAX_QUERY_LENGTH || rawAccount.length > MAX_ACCOUNT_LENGTH) {
      return c.json({ error: 'invalid_identifier' }, 400);
    }

    const identifier = parseIdentifier(rawQuery);
    if (!identifier.valid) {
      return c.json(
        {
          error: 'invalid_identifier',
          identifier: { kind: identifier.kind, normalized: '', valid: false },
        },
        400,
      );
    }

    const account = rawAccount.trim() ? parsePolishAccount(rawAccount) : null;
    if (account && !account.valid) {
      return c.json({ error: 'invalid_bank_account' }, 400);
    }

    const { company, registers, timeline } = await queryRegisters(
      identifier,
      account,
      c.env ?? {},
      { fetchImpl },
    );
    const { verdict, reasons } = computeVerdict(registers, company.bankAccountVerified);

    const payload: LookupResponse = {
      checkedAt: new Date().toISOString(),
      mode: 'worker',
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

    return c.json(payload);
  });

  app.notFound((c) => c.json({ error: 'not_found' }, 404));
  app.onError((_error, c) => c.json({ error: 'internal_error' }, 500));

  return app;
}

export default createWorkerApp();
