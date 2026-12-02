/*
 * Lookup result: verdict stamp, reasons, company card, one row per register with its own
 * status and official link, and the change timeline. Register codes go through the data
 * dictionaries so the card reads in the page language. All values are rendered as text nodes.
 */
import type { LookupResponse, RegisterFinding, RegisterStatus } from '../../worker/src/types';
import {
  entityStatusName,
  formatShareCapital,
  legalFormName,
  vatStatusName,
} from '../lib/dictionaries';
import { hasKey, t, type Locale, type MessageKey } from '../lib/i18n';
import { formatDate, formatDateTime, safeRegisterUrl } from '../lib/safe';
import { Icon } from './Icon';
import { Stamp } from './Stamp';

const REGISTER_NAMES: Record<RegisterFinding['source'], MessageKey> = {
  krs: 'reg.krs.name',
  vat_whitelist: 'reg.vat.name',
  vies: 'reg.vies.name',
  gleif: 'reg.gleif.name',
  ceidg: 'reg.ceidg.name',
};

const REGISTER_HOMES: Record<RegisterFinding['source'], string> = {
  krs: 'https://wyszukiwarka-krs.ms.gov.pl/',
  vat_whitelist: 'https://www.podatki.gov.pl/wykaz-podatnikow-vat-wyszukiwarka',
  vies: 'https://ec.europa.eu/taxation_customs/vies/',
  gleif: 'https://search.gleif.org/',
  ceidg: 'https://aplikacja.ceidg.gov.pl/ceidg/ceidg.public.ui/search.aspx',
};

export const STATUS_CLASS: Record<RegisterStatus, string> = {
  ok: 'badge-ok',
  warning: 'badge-warn',
  danger: 'badge-stop',
  not_found: 'badge-muted',
  not_connected: 'badge-muted',
  error: 'badge-warn',
};

export function statusLabel(locale: Locale, status: RegisterStatus): string {
  const keys: Record<RegisterStatus, MessageKey> = {
    ok: 'status.ok',
    warning: 'status.warning',
    danger: 'status.danger',
    not_found: 'status.notFound',
    not_connected: 'status.notConnected',
    error: 'status.error',
  };
  return t(locale, keys[status]);
}

function findingText(locale: Locale, summary: string): string {
  const key = `finding.${summary}`;
  return hasKey(key) ? t(locale, key) : summary;
}

function reasonText(locale: Locale, reason: string): string | null {
  const key = `reason.${reason}`;
  if (hasKey(key)) return t(locale, key);
  const [source, summary] = reason.split(':');
  const sourceKey = `finding.${summary ?? ''}`;
  if (source && hasKey(sourceKey))
    return `${t(locale, REGISTER_NAMES[source as RegisterFinding['source']] ?? 'reg.krs.name')}: ${t(locale, sourceKey)}`;
  return null;
}

export function ResultPanel({ locale, result }: { locale: Locale; result: LookupResponse }) {
  const { company } = result;
  const rows: { key: MessageKey; value: string | null }[] = [
    { key: 'card.name', value: company.name },
    { key: 'card.legalForm', value: legalFormName(company.legalForm, locale) },
    { key: 'card.status', value: entityStatusName(company.status, locale) },
    { key: 'card.nip', value: company.nip },
    { key: 'card.krs', value: company.krs },
    { key: 'card.regon', value: company.regon },
    { key: 'card.lei', value: company.lei },
    { key: 'card.address', value: company.address },
    { key: 'card.shareCapital', value: formatShareCapital(company.shareCapital, locale) },
    { key: 'card.vatStatus', value: vatStatusName(company.vatStatus, locale) },
  ];
  const reasons = result.reasons
    .map((reason) => reasonText(locale, reason))
    .filter((reason): reason is string => reason !== null);
  const bank =
    company.bankAccountVerified === true
      ? t(locale, 'card.bankYes')
      : company.bankAccountVerified === false
        ? t(locale, 'card.bankNo')
        : t(locale, 'card.bankUnchecked');

  return (
    <div class="result" id="result-body">
      <div class="result-top">
        <Stamp locale={locale} level={result.verdict} animate />
        <div class="result-summary">
          <h3 id="result-heading" tabindex={-1}>
            {company.name ?? t(locale, 'result.unnamed')}
          </h3>
          <p class="muted">
            {t(locale, 'result.checkedAt', { date: formatDateTime(result.checkedAt, locale) })}
          </p>
          {reasons.length > 0 ? (
            <ul class="reason-list">
              {reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      {result.mode === 'direct' ? (
        <p class="notice" role="note">
          <Icon name="info" size={18} />
          <span>{t(locale, 'result.directNote')}</span>
        </p>
      ) : null}

      <div class="result-grid">
        <section class="card" aria-labelledby="card-heading">
          <h3 id="card-heading">{t(locale, 'card.title')}</h3>
          <dl class="meta-list">
            {rows
              .filter((row) => row.value)
              .map((row) => (
                <div key={row.key}>
                  <dt>{t(locale, row.key)}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            <div>
              <dt>{t(locale, 'card.bankAccount')}</dt>
              <dd>{bank}</dd>
            </div>
          </dl>
        </section>

        <section class="card" aria-labelledby="findings-heading">
          <h3 id="findings-heading">{t(locale, 'result.registers')}</h3>
          <ul class="finding-list">
            {result.registers.map((item) => (
              <li key={item.source}>
                <div class="finding-head">
                  <strong>{t(locale, REGISTER_NAMES[item.source])}</strong>
                  <span class={`badge ${STATUS_CLASS[item.status]}`}>
                    {statusLabel(locale, item.status)}
                  </span>
                </div>
                <p class="muted">{findingText(locale, item.summary)}</p>
                <a
                  href={safeRegisterUrl(item.sourceUrl, REGISTER_HOMES[item.source])}
                  rel="noopener noreferrer"
                  target="_blank"
                  class="link-arrow"
                >
                  {t(locale, 'result.openRegister')}
                  <Icon name="external" size={16} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section class="card" aria-labelledby="timeline-heading">
        <h3 id="timeline-heading">{t(locale, 'timeline.title')}</h3>
        {result.timeline.length > 0 ? (
          <ol class="timeline">
            {result.timeline.map((event) => (
              <li key={`${event.source}-${event.date}-${event.label}`}>
                <time dateTime={event.date}>{formatDate(event.date, locale)}</time>
                <span>
                  {hasKey(`event.${event.label}`)
                    ? t(locale, `event.${event.label}` as MessageKey)
                    : event.label}
                  <span class="muted"> · {t(locale, REGISTER_NAMES[event.source])}</span>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p class="muted">{t(locale, 'timeline.empty')}</p>
        )}
      </section>
      <p class="fine-print">{t(locale, 'result.disclaimer')}</p>
    </div>
  );
}
