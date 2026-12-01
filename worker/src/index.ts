/*
 * Hono Cloudflare Worker API for Verifirm.
 * Proxies official public business registers with rate limiting, strict CORS,
 * identifier validation and zero logging of search queries or personal data.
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

function isAllowedOrigin(origin: string | undefined, configured?: string): string | null {
  if (!origin) return null;
  if (configured && origin === configured) return origin;
  if (origin === 'https://verifirm.dawidolko.pl') return origin;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
  return null;
}

export function createWorkerApp(options: WorkerOptions = {}) {
  const app = new Hono<{ Bindings: WorkerBindings }>();
  const hits = new Map<string, number[]>();
  const limit = options.rateLimitPerMinute ?? 30;
  const fetchImpl = options.fetchImpl ?? fetch;

  app.use('/api/*', async (c, next) => {
    const allowed = isAllowedOrigin(c.req.header('Origin'), c.env?.ALLOWED_ORIGIN);
    if (allowed) {
      c.header('Access-Control-Allow-Origin', allowed);
      c.header('Vary', 'Origin');
    }
    c.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
    c.header('Cache-Control', 'no-store');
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
    const ip = c.req.header('CF-Connecting-IP') ?? 'local';
    const now = Date.now();
    const recent = (hits.get(ip) ?? []).filter((ts) => now - ts < 60_000);
    if (recent.length >= limit) {
      c.header('Retry-After', '60');
      return c.json({ error: 'rate_limited' }, 429);
    }
    recent.push(now);
    hits.set(ip, recent);

    const rawQuery = c.req.query('q') ?? '';
    const rawAccount = c.req.query('account') ?? '';
    const identifier = parseIdentifier(rawQuery);
    if (!identifier.valid) {
      return c.json(
        {
          error: 'invalid_identifier',
          identifier: {
            kind: identifier.kind,
            normalized: identifier.normalized,
            valid: false,
          },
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
      fetchImpl,
    );
    const { verdict, reasons } = computeVerdict(registers, company.bankAccountVerified);

    const payload: LookupResponse = {
      checkedAt: new Date().toISOString(),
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

  return app;
}

export default createWorkerApp();
