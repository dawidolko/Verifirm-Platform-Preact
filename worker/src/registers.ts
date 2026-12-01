/*
 * Official register API adapters for KRS (Ministry of Justice), Polish VAT White List (MF),
 * EU VIES (European Commission), GLEIF LEI and CEIDG.
 * Never logs search terms, personal data or API tokens; skips CEIDG cleanly when unconfigured.
 */
import type { ParsedAccount, ParsedIdentifier } from '../../src/lib/identifiers';
import type { CompanySummary, CompanyTimelineEvent, RegisterFinding } from './types';

export interface RegisterEnv {
  CEIDG_API_TOKEN?: string;
}

export interface RegisterQueryOutput {
  company: CompanySummary;
  registers: RegisterFinding[];
  timeline: CompanyTimelineEvent[];
}

type FetchLike = typeof fetch;

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

async function fetchJson(
  fetchImpl: FetchLike,
  url: string,
  headers: Record<string, string> = {},
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> | null }> {
  const response = await fetchImpl(url, {
    headers: { Accept: 'application/json', ...headers },
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) {
    return { ok: false, status: response.status, data: null };
  }
  const data = (await response.json()) as Record<string, unknown>;
  return { ok: true, status: response.status, data };
}

export async function queryRegisters(
  identifier: ParsedIdentifier,
  account: ParsedAccount | null,
  env: RegisterEnv,
  fetchImpl: FetchLike = fetch,
): Promise<RegisterQueryOutput> {
  const checkedAt = new Date().toISOString();
  const date = todayIso();
  const registers: RegisterFinding[] = [];
  const timeline: CompanyTimelineEvent[] = [];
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
    boardMembers: [],
    shareCapital: null,
  };

  if (identifier.kind === 'eu_vat' && identifier.countryCode === 'PL' && identifier.vatNumber) {
    company.nip = identifier.vatNumber;
  }

  if (company.nip || company.regon) {
    const mfPath = company.nip
      ? `https://wl-api.mf.gov.pl/api/search/nip/${company.nip}?date=${date}`
      : `https://wl-api.mf.gov.pl/api/search/regon/${company.regon}?date=${date}`;
    try {
      const res = await fetchJson(fetchImpl, mfPath);
      const subject = (res.data?.result as { subject?: Record<string, unknown> } | undefined)
        ?.subject;
      if (res.ok && subject) {
        const statusVat = String(subject.statusVat ?? '');
        company.name = company.name ?? (typeof subject.name === 'string' ? subject.name : null);
        company.nip = company.nip ?? (typeof subject.nip === 'string' ? subject.nip : null);
        company.krs = company.krs ?? (typeof subject.krs === 'string' ? subject.krs : null);
        company.regon = company.regon ?? (typeof subject.regon === 'string' ? subject.regon : null);
        company.address =
          company.address ??
          (typeof subject.workingAddress === 'string' && subject.workingAddress
            ? subject.workingAddress
            : typeof subject.residenceAddress === 'string'
              ? subject.residenceAddress
              : null);
        company.vatStatus = statusVat || null;

        const accounts = Array.isArray(subject.accountNumbers)
          ? subject.accountNumbers.map(String)
          : [];
        if (account && account.valid) {
          company.bankAccountVerified = accounts.includes(account.nrb);
        }

        const isActiveVat = statusVat === 'Czynny';
        registers.push({
          source: 'vat_whitelist',
          status: isActiveVat ? 'ok' : 'warning',
          summary: statusVat || 'found',
          sourceUrl: 'https://www.podatki.gov.pl/wykaz-podatnikow-vat-wyszukiwarka',
          checkedAt,
          details: {
            statusVat: statusVat || null,
            registeredAccounts: accounts.length,
            bankAccountVerified: company.bankAccountVerified,
          },
        });
        if (typeof subject.registrationLegalDate === 'string' && subject.registrationLegalDate) {
          timeline.push({
            date: subject.registrationLegalDate,
            source: 'vat_whitelist',
            label: 'VAT registration',
          });
        }
      } else {
        registers.push({
          source: 'vat_whitelist',
          status: 'not_found',
          summary: 'not_found',
          sourceUrl: 'https://www.podatki.gov.pl/wykaz-podatnikow-vat-wyszukiwarka',
          checkedAt,
          details: { httpStatus: res.status },
        });
      }
    } catch {
      registers.push({
        source: 'vat_whitelist',
        status: 'error',
        summary: 'upstream_unavailable',
        sourceUrl: 'https://www.podatki.gov.pl/wykaz-podatnikow-vat-wyszukiwarka',
        checkedAt,
        details: {},
      });
    }
  }

  if (company.krs) {
    const krsUrl = `https://api-krs.ms.gov.pl/api/krs/OdpisAktualny/${company.krs}?rejestr=P&format=json`;
    try {
      const res = await fetchJson(fetchImpl, krsUrl);
      const odpis = res.data?.odpis as Record<string, unknown> | undefined;
      if (res.ok && odpis) {
        const dane = (odpis.dane as Record<string, unknown> | undefined) ?? {};
        const dzial1 = (dane.dzial1 as Record<string, unknown> | undefined) ?? {};
        const podmiot = (dzial1.danePodmiotu as Record<string, unknown> | undefined) ?? {};
        if (typeof podmiot.nazwa === 'string') company.name = podmiot.nazwa;
        if (typeof podmiot.formaPrawna === 'string') company.legalForm = podmiot.formaPrawna;
        company.status = 'active';
        registers.push({
          source: 'krs',
          status: 'ok',
          summary: 'active_in_krs',
          sourceUrl: 'https://wyszukiwarka-krs.ms.gov.pl/',
          checkedAt,
          details: {
            krs: company.krs,
            legalForm: company.legalForm,
          },
        });
      } else {
        registers.push({
          source: 'krs',
          status: 'not_found',
          summary: 'not_found',
          sourceUrl: 'https://wyszukiwarka-krs.ms.gov.pl/',
          checkedAt,
          details: { httpStatus: res.status },
        });
      }
    } catch {
      registers.push({
        source: 'krs',
        status: 'error',
        summary: 'upstream_unavailable',
        sourceUrl: 'https://wyszukiwarka-krs.ms.gov.pl/',
        checkedAt,
        details: {},
      });
    }
  }

  const viesCountry =
    identifier.kind === 'eu_vat' ? identifier.countryCode : company.nip ? 'PL' : null;
  const viesNumber = identifier.kind === 'eu_vat' ? identifier.vatNumber : company.nip;

  if (viesCountry && viesNumber) {
    const viesUrl = `https://ec.europa.eu/taxation_customs/vies/rest-api/ms/${viesCountry}/vat/${viesNumber}`;
    try {
      const res = await fetchJson(fetchImpl, viesUrl);
      if (res.ok && res.data) {
        const isValid = Boolean(res.data.isValid);
        if (typeof res.data.name === 'string' && res.data.name !== '---' && !company.name) {
          company.name = res.data.name;
        }
        if (
          typeof res.data.address === 'string' &&
          res.data.address !== '---' &&
          !company.address
        ) {
          company.address = res.data.address;
        }
        registers.push({
          source: 'vies',
          status: isValid ? 'ok' : 'warning',
          summary: isValid ? 'eu_vat_valid' : 'eu_vat_invalid',
          sourceUrl: 'https://ec.europa.eu/taxation_customs/vies/',
          checkedAt,
          details: { country: viesCountry, valid: isValid },
        });
      } else {
        registers.push({
          source: 'vies',
          status: 'error',
          summary: 'upstream_unavailable',
          sourceUrl: 'https://ec.europa.eu/taxation_customs/vies/',
          checkedAt,
          details: { httpStatus: res.status },
        });
      }
    } catch {
      registers.push({
        source: 'vies',
        status: 'error',
        summary: 'upstream_unavailable',
        sourceUrl: 'https://ec.europa.eu/taxation_customs/vies/',
        checkedAt,
        details: {},
      });
    }
  }

  if (company.lei) {
    const gleifUrl = `https://api.gleif.org/api/v1/lei-records/${company.lei}`;
    try {
      const res = await fetchJson(fetchImpl, gleifUrl);
      const attrs = (res.data?.data as { attributes?: Record<string, unknown> } | undefined)
        ?.attributes;
      if (res.ok && attrs) {
        const entity = (attrs.entity as Record<string, unknown> | undefined) ?? {};
        const legalName = (entity.legalName as { name?: string } | undefined)?.name ?? null;
        const status = typeof entity.status === 'string' ? entity.status : null;
        if (legalName && !company.name) company.name = legalName;
        company.status = status;
        registers.push({
          source: 'gleif',
          status: status === 'ACTIVE' ? 'ok' : 'warning',
          summary: status ?? 'found',
          sourceUrl: `https://search.gleif.org/#/record/${company.lei}`,
          checkedAt,
          details: { lei: company.lei, status },
        });
      } else {
        registers.push({
          source: 'gleif',
          status: 'not_found',
          summary: 'not_found',
          sourceUrl: 'https://search.gleif.org/',
          checkedAt,
          details: { httpStatus: res.status },
        });
      }
    } catch {
      registers.push({
        source: 'gleif',
        status: 'error',
        summary: 'upstream_unavailable',
        sourceUrl: 'https://search.gleif.org/',
        checkedAt,
        details: {},
      });
    }
  }

  if (company.nip) {
    if (!env.CEIDG_API_TOKEN) {
      registers.push({
        source: 'ceidg',
        status: 'not_connected',
        summary: 'not_connected',
        sourceUrl: 'https://aplikacja.ceidg.gov.pl/ceidg/ceidg.public.ui/search.aspx',
        checkedAt,
        details: {},
      });
    } else {
      const ceidgUrl = `https://dane.biznes.gov.pl/api/ceidg/v2/firmy?nip=${company.nip}`;
      try {
        const res = await fetchJson(fetchImpl, ceidgUrl, {
          Authorization: `Bearer ${env.CEIDG_API_TOKEN}`,
        });
        const firmy = Array.isArray(res.data?.firma) ? res.data.firma : [];
        const first = firmy[0] as Record<string, unknown> | undefined;
        if (res.ok && first) {
          const status = typeof first.status === 'string' ? first.status : null;
          if (typeof first.nazwa === 'string' && !company.name) company.name = first.nazwa;
          company.status = company.status ?? status;
          registers.push({
            source: 'ceidg',
            status: status === 'AKTYWNY' ? 'ok' : 'warning',
            summary: status ?? 'found',
            sourceUrl: 'https://aplikacja.ceidg.gov.pl/ceidg/ceidg.public.ui/search.aspx',
            checkedAt,
            details: { status },
          });
        } else {
          registers.push({
            source: 'ceidg',
            status: 'not_found',
            summary: 'not_found',
            sourceUrl: 'https://aplikacja.ceidg.gov.pl/ceidg/ceidg.public.ui/search.aspx',
            checkedAt,
            details: { httpStatus: res.status },
          });
        }
      } catch {
        registers.push({
          source: 'ceidg',
          status: 'error',
          summary: 'upstream_unavailable',
          sourceUrl: 'https://aplikacja.ceidg.gov.pl/ceidg/ceidg.public.ui/search.aspx',
          checkedAt,
          details: {},
        });
      }
    }
  }

  timeline.sort((a, b) => b.date.localeCompare(a.date));
  return { company, registers, timeline };
}
