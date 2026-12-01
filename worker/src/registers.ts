/*
 * Official register adapters for KRS (Ministry of Justice), the Polish VAT white list (MF),
 * EU VIES (European Commission), GLEIF LEI and CEIDG.
 *
 * Every URL is built from a fixed host plus an identifier that already passed checksum
 * validation, so the code is not an open proxy and cannot be pointed at another host.
 * Search terms, personal data and API tokens are never logged. Natural persons are never
 * profiled: representatives, partners and home addresses are not read or returned.
 * The same module runs inside the Worker and, for CORS-open registers, in the browser.
 */
import type { ParsedAccount, ParsedIdentifier } from '../../src/lib/identifiers';
import type {
  CompanySummary,
  CompanyTimelineEvent,
  RegisterFinding,
  RegisterKey,
  RegisterStatus,
} from './types';

export interface RegisterEnv {
  CEIDG_API_TOKEN?: string;
}

export interface RegisterQueryOutput {
  company: CompanySummary;
  registers: RegisterFinding[];
  timeline: CompanyTimelineEvent[];
}

export interface RegisterQueryOptions {
  fetchImpl?: typeof fetch;
  skip?: readonly RegisterKey[];
  timeoutMs?: number;
}

type Details = RegisterFinding['details'];
type Json = Record<string, unknown>;

interface Context {
  company: CompanySummary;
  account: ParsedAccount | null;
  identifier: ParsedIdentifier;
  env: RegisterEnv;
  fetchImpl: typeof fetch;
  timeoutMs: number;
  checkedAt: string;
  date: string;
}

interface Outcome {
  finding: RegisterFinding;
  patch?: Partial<CompanySummary>;
  events?: CompanyTimelineEvent[];
}

const SOURCE_URLS: Record<RegisterKey, string> = {
  krs: 'https://wyszukiwarka-krs.ms.gov.pl/',
  vat_whitelist: 'https://www.podatki.gov.pl/wykaz-podatnikow-vat-wyszukiwarka',
  vies: 'https://ec.europa.eu/taxation_customs/vies/',
  gleif: 'https://search.gleif.org/',
  ceidg: 'https://aplikacja.ceidg.gov.pl/ceidg/ceidg.public.ui/search.aspx',
};

const ORDER: readonly RegisterKey[] = ['krs', 'vat_whitelist', 'vies', 'gleif', 'ceidg'];
const MAX_TEXT = 240;

function text(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed === '---') return null;
  return trimmed.slice(0, MAX_TEXT);
}

function record(value: unknown): Json {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Json) : {};
}

function isoFromPolishDate(value: unknown): string | null {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(typeof value === 'string' ? value : '');
  return match ? `${match[3]}-${match[2]}-${match[1]}` : null;
}

function isoDate(value: unknown): string | null {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(typeof value === 'string' ? value : '');
  return match ? match[1] : null;
}

function finding(
  ctx: Context,
  source: RegisterKey,
  status: RegisterStatus,
  summary: string,
  details: Details = {},
  sourceUrl: string = SOURCE_URLS[source],
): RegisterFinding {
  return { source, status, summary, sourceUrl, checkedAt: ctx.checkedAt, details };
}

async function getJson(
  ctx: Context,
  url: string,
  headers: Record<string, string> = {},
): Promise<{ ok: boolean; status: number; data: Json }> {
  const response = await ctx.fetchImpl(url, {
    headers: { Accept: 'application/json', ...headers },
    signal: AbortSignal.timeout(ctx.timeoutMs),
    redirect: 'error',
  });
  if (!response.ok) return { ok: false, status: response.status, data: {} };
  return { ok: true, status: response.status, data: record(await response.json()) };
}

function unavailable(ctx: Context, source: RegisterKey, httpStatus?: number): Outcome {
  return {
    finding: finding(
      ctx,
      source,
      'error',
      'upstream_unavailable',
      httpStatus ? { httpStatus } : {},
    ),
  };
}

async function runVatWhitelist(ctx: Context): Promise<Outcome> {
  const { company } = ctx;
  const path = company.nip ? `nip/${company.nip}` : company.regon ? `regon/${company.regon}` : null;
  if (!path) return unavailable(ctx, 'vat_whitelist');
  const res = await getJson(ctx, `https://wl-api.mf.gov.pl/api/search/${path}?date=${ctx.date}`);
  if (!res.ok) return unavailable(ctx, 'vat_whitelist', res.status);

  const subject = record(record(res.data.result).subject);
  if (Object.keys(subject).length === 0) {
    return {
      finding: finding(ctx, 'vat_whitelist', 'warning', 'not_on_vat_list', {}),
      patch: { vatStatus: 'Niezarejestrowany' },
    };
  }

  const statusVat = text(subject.statusVat);
  const accounts = Array.isArray(subject.accountNumbers) ? subject.accountNumbers.map(String) : [];
  const verified = ctx.account && ctx.account.valid ? accounts.includes(ctx.account.nrb) : null;
  const isLegalEntity = Boolean(text(subject.krs));
  const address =
    text(subject.workingAddress) ?? (isLegalEntity ? text(subject.residenceAddress) : null);
  const registered = isoDate(subject.registrationLegalDate);

  return {
    finding: finding(
      ctx,
      'vat_whitelist',
      statusVat === 'Czynny' ? 'ok' : 'warning',
      statusVat ?? 'found',
      {
        statusVat,
        registeredAccounts: accounts.length,
        bankAccountVerified: verified,
      },
    ),
    patch: {
      name: text(subject.name),
      nip: text(subject.nip),
      krs: text(subject.krs),
      regon: text(subject.regon),
      address,
      vatStatus: statusVat,
      bankAccountVerified: verified,
    },
    events: registered
      ? [{ date: registered, source: 'vat_whitelist', label: 'vat_registration' }]
      : [],
  };
}

async function runKrs(ctx: Context): Promise<Outcome> {
  const krs = ctx.company.krs;
  if (!krs) return unavailable(ctx, 'krs');
  let res = await getJson(
    ctx,
    `https://api-krs.ms.gov.pl/api/krs/OdpisAktualny/${krs}?rejestr=P&format=json`,
  );
  if (!res.ok && res.status === 404) {
    res = await getJson(
      ctx,
      `https://api-krs.ms.gov.pl/api/krs/OdpisAktualny/${krs}?rejestr=S&format=json`,
    );
  }
  if (!res.ok && res.status === 404) {
    return { finding: finding(ctx, 'krs', 'not_found', 'not_found', { httpStatus: 404 }) };
  }
  if (!res.ok) return unavailable(ctx, 'krs', res.status);

  const odpis = record(res.data.odpis);
  const header = record(odpis.naglowekA);
  const section = record(record(odpis.dane).dzial1);
  const subject = record(section.danePodmiotu);
  const ids = record(subject.identyfikatory);
  const home = record(section.siedzibaIAdres);
  const addr = record(home.adres);
  const capital = record(record(section.kapital).wysokoscKapitaluZakladowego);
  const street = [text(addr.ulica), text(addr.nrDomu)].filter(Boolean).join(' ');
  const city = [text(addr.kodPocztowy), text(addr.miejscowosc)].filter(Boolean).join(' ');
  const address = [street, city].filter(Boolean).join(', ') || null;
  const capitalValue = text(capital.wartosc);
  const registered = isoFromPolishDate(header.dataRejestracjiWKRS);
  const lastEntry = isoFromPolishDate(header.dataOstatniegoWpisu);
  const events: CompanyTimelineEvent[] = [];
  if (registered) events.push({ date: registered, source: 'krs', label: 'krs_registration' });
  if (lastEntry) events.push({ date: lastEntry, source: 'krs', label: 'krs_last_entry' });

  return {
    finding: finding(ctx, 'krs', 'ok', 'active_in_krs', {
      krs,
      legalForm: text(subject.formaPrawna),
    }),
    patch: {
      name: text(subject.nazwa),
      legalForm: text(subject.formaPrawna),
      status: 'active',
      nip: text(ids.nip),
      regon: text(ids.regon),
      address,
      shareCapital: capitalValue ? `${capitalValue} ${text(capital.waluta) ?? ''}`.trim() : null,
    },
    events,
  };
}

async function runVies(ctx: Context): Promise<Outcome> {
  const { identifier, company } = ctx;
  const country = identifier.kind === 'eu_vat' ? identifier.countryCode : company.nip ? 'PL' : null;
  const number = identifier.kind === 'eu_vat' ? identifier.vatNumber : company.nip;
  if (!country || !number) return unavailable(ctx, 'vies');
  const res = await getJson(
    ctx,
    `https://ec.europa.eu/taxation_customs/vies/rest-api/ms/${country}/vat/${number}`,
  );
  if (!res.ok) return unavailable(ctx, 'vies', res.status);
  const userError = text(res.data.userError);
  if (userError && userError !== 'VALID' && userError !== 'INVALID') {
    return {
      finding: finding(ctx, 'vies', 'error', 'upstream_unavailable', { userError }),
    };
  }
  const valid = res.data.isValid === true;
  return {
    finding: finding(
      ctx,
      'vies',
      valid ? 'ok' : 'warning',
      valid ? 'eu_vat_valid' : 'eu_vat_invalid',
      {
        country,
        valid,
      },
    ),
    patch: valid ? { name: text(res.data.name), address: text(res.data.address) } : {},
  };
}

async function runGleif(ctx: Context): Promise<Outcome> {
  const lei = ctx.company.lei;
  if (!lei) return unavailable(ctx, 'gleif');
  const res = await getJson(ctx, `https://api.gleif.org/api/v1/lei-records/${lei}`);
  if (!res.ok && res.status === 404) {
    return { finding: finding(ctx, 'gleif', 'not_found', 'not_found', { httpStatus: 404 }) };
  }
  if (!res.ok) return unavailable(ctx, 'gleif', res.status);
  const attributes = record(record(res.data.data).attributes);
  const entity = record(attributes.entity);
  const registration = record(attributes.registration);
  const status = text(entity.status);
  const legal = record(entity.legalAddress);
  const lines = Array.isArray(legal.addressLines) ? legal.addressLines.map(String).slice(0, 2) : [];
  const address =
    [lines.join(' '), text(legal.postalCode), text(legal.city)].filter(Boolean).join(', ') || null;
  const registered = isoDate(registration.initialRegistrationDate);
  return {
    finding: finding(
      ctx,
      'gleif',
      status === 'ACTIVE' ? 'ok' : 'warning',
      status ?? 'found',
      { lei, status, registrationStatus: text(registration.status) },
      `https://search.gleif.org/#/record/${lei}`,
    ),
    patch: {
      name: text(record(entity.legalName).name),
      status,
      address,
    },
    events: registered ? [{ date: registered, source: 'gleif', label: 'lei_registration' }] : [],
  };
}

async function runCeidg(ctx: Context): Promise<Outcome> {
  const token = ctx.env.CEIDG_API_TOKEN;
  if (!token) {
    return { finding: finding(ctx, 'ceidg', 'not_connected', 'not_connected') };
  }
  const nip = ctx.company.nip;
  if (!nip) return unavailable(ctx, 'ceidg');
  const res = await getJson(ctx, `https://dane.biznes.gov.pl/api/ceidg/v2/firmy?nip=${nip}`, {
    Authorization: `Bearer ${token}`,
  });
  if (!res.ok) return unavailable(ctx, 'ceidg', res.status);
  const list = Array.isArray(res.data.firmy)
    ? res.data.firmy
    : Array.isArray(res.data.firma)
      ? res.data.firma
      : [];
  const first = record(list[0]);
  if (Object.keys(first).length === 0) {
    return { finding: finding(ctx, 'ceidg', 'not_found', 'not_found') };
  }
  const status = text(first.status);
  const level: RegisterStatus =
    status === 'AKTYWNY' ? 'ok' : status === 'WYKRESLONY' ? 'danger' : 'warning';
  return {
    finding: finding(ctx, 'ceidg', level, status ?? 'found', { status }),
    patch: { name: text(first.nazwa), status },
  };
}

const RUNNERS: Record<RegisterKey, (ctx: Context) => Promise<Outcome>> = {
  krs: runKrs,
  vat_whitelist: runVatWhitelist,
  vies: runVies,
  gleif: runGleif,
  ceidg: runCeidg,
};

function canRun(key: RegisterKey, ctx: Context): boolean {
  const { company, identifier } = ctx;
  if (key === 'krs') return Boolean(company.krs);
  if (key === 'vat_whitelist') return Boolean(company.nip || company.regon);
  if (key === 'vies') {
    return identifier.kind === 'eu_vat' ? Boolean(identifier.vatNumber) : Boolean(company.nip);
  }
  if (key === 'gleif') return Boolean(company.lei);
  return Boolean(company.nip);
}

function mergePatch(company: CompanySummary, patch: Partial<CompanySummary> | undefined): void {
  if (!patch) return;
  const target = company as unknown as Record<string, unknown>;
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === undefined) continue;
    if (target[key] === null || target[key] === undefined) target[key] = value;
  }
}

export async function queryRegisters(
  identifier: ParsedIdentifier,
  account: ParsedAccount | null,
  env: RegisterEnv,
  options: RegisterQueryOptions = {},
): Promise<RegisterQueryOutput> {
  const skip = new Set(options.skip ?? []);
  const company: CompanySummary = {
    name: null,
    legalForm: null,
    status: null,
    nip: identifier.kind === 'nip' ? identifier.normalized : null,
    krs: identifier.kind === 'krs' ? identifier.normalized : null,
    regon: identifier.kind === 'regon' ? identifier.normalized : null,
    lei: identifier.kind === 'lei' ? identifier.normalized : null,
    address: null,
    vatStatus: null,
    bankAccountVerified: null,
    shareCapital: null,
  };
  if (identifier.kind === 'eu_vat' && identifier.countryCode === 'PL' && identifier.vatNumber) {
    company.nip = identifier.vatNumber;
  }

  const ctx: Context = {
    company,
    account,
    identifier,
    env,
    fetchImpl: options.fetchImpl ?? fetch,
    timeoutMs: options.timeoutMs ?? 8_000,
    checkedAt: new Date().toISOString(),
    date: new Date().toISOString().slice(0, 10),
  };

  const registers: RegisterFinding[] = [];
  const timeline: CompanyTimelineEvent[] = [];
  const done = new Set<RegisterKey>();

  for (const key of skip) done.add(key);

  for (let pass = 0; pass < 2; pass += 1) {
    const keys = ORDER.filter((key) => !done.has(key) && canRun(key, ctx));
    for (const key of keys) done.add(key);
    const outcomes = await Promise.all(
      keys.map((key) => RUNNERS[key](ctx).catch((): Outcome => unavailable(ctx, key))),
    );
    for (const outcome of outcomes) {
      registers.push(outcome.finding);
      mergePatch(company, outcome.patch);
      timeline.push(...(outcome.events ?? []));
    }
  }

  for (const key of skip) {
    if (canRun(key, ctx)) registers.push(finding(ctx, key, 'not_connected', 'needs_worker'));
  }

  registers.sort((a, b) => ORDER.indexOf(a.source) - ORDER.indexOf(b.source));
  timeline.sort((a, b) => b.date.localeCompare(a.date));
  return { company, registers, timeline };
}
