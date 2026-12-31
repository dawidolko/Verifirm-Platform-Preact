/*
 * Lookup result: verdict stamp, reasons, company card, one row per register with its own
 * status and official link, and the change timeline. Below the verdict the reader starts the next
 * check or copies the whole result as plain text, and a register that has to be opened by hand
 * offers its number for copying. Register codes go through the data dictionaries so the card
 * reads in the page language. All values are rendered as text nodes.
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
import { CopyButton } from './CopyButton';
import { Icon } from './Icon';
import { Stamp } from './Stamp';

const REGISTER_NAMES: Record<RegisterFinding['source'], MessageKey> = {
  krs: 'reg.krs.name',
  vat_whitelist: 'reg.vat.name',
  vies: 'reg.vies.name',
  gleif: 'reg.gleif.name',
};

const REGISTER_HOMES: Record<RegisterFinding['source'], string> = {
  krs: 'https://wyszukiwarka-krs.ms.gov.pl/',
  vat_whitelist: 'https://www.podatki.gov.pl/wykaz-podatnikow-vat-wyszukiwarka',
  vies: 'https://ec.europa.eu/taxation_customs/vies/',
  gleif: 'https://search.gleif.org/',
};

export const STATUS_CLASS: Record<RegisterStatus, string> = {
  ok: 'badge-ok',
  warning: 'badge-warn',
  danger: 'badge-stop',
  not_found: 'badge-warn',
  not_applicable: 'badge-muted',
  manual: 'badge-muted',
  error: 'badge-warn',
};

export function statusLabel(locale: Locale, status: RegisterStatus): string {
  const keys: Record<RegisterStatus, MessageKey> = {
    ok: 'status.ok',
    warning: 'status.warning',
    danger: 'status.danger',
    not_found: 'status.notFound',
    not_applicable: 'status.notApplicable',
    manual: 'status.manual',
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

interface Line {
  label: string;
  value: string;
}

function resultAsText(
  locale: Locale,
  result: LookupResponse,
  heading: string,
  reasons: readonly string[],
  lines: readonly Line[],
): string {
  return [
    `${t(locale, `verdict.${result.verdict}` as MessageKey)}: ${heading}`,
    t(locale, 'result.checkedAt', { date: formatDateTime(result.checkedAt, locale) }),
    ...reasons,
    '',
    ...lines.map((line) => `${line.label}: ${line.value}`),
    '',
    ...result.registers.map(
      (item) =>
        `${t(locale, REGISTER_NAMES[item.source])}: ${statusLabel(locale, item.status)}. ${findingText(locale, item.summary)}`,
    ),
    '',
    t(locale, 'result.disclaimer'),
  ].join('\n');
}

function bankText(locale: Locale, verified: boolean | null, accountGiven: boolean): string {
  if (verified === true) return t(locale, 'card.bankYes');
  if (verified === false) return t(locale, 'card.bankNo');
  return t(locale, accountGiven ? 'card.bankNotCompared' : 'card.bankUnchecked');
}

export function ResultPanel({
  locale,
  result,
  accountGiven,
  onAgain,
}: {
  locale: Locale;
  result: LookupResponse;
  accountGiven: boolean;
  onAgain: () => void;
}) {
  const { company, identifier } = result;
  const heading =
    company.name ??
    (result.verdict === 'incomplete'
      ? t(locale, 'result.noMatch', { value: identifier.normalized })
      : t(locale, 'result.unnamed'));
  const vatNumber =
    identifier.kind === 'eu_vat' ? identifier.normalized : company.nip ? `PL${company.nip}` : null;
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
  const lines: Line[] = rows
    .filter((row): row is { key: MessageKey; value: string } => Boolean(row.value))
    .map((row) => ({ label: t(locale, row.key), value: row.value }));
  lines.push({
    label: t(locale, 'card.bankAccount'),
    value: bankText(locale, company.bankAccountVerified, accountGiven),
  });

  return (
    <div class="result" id="result-body">
      <div class="result-top">
        <Stamp locale={locale} level={result.verdict} animate />
        <div class="result-summary">
          <h3 id="result-heading" tabindex={-1}>
            {heading}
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
          <div class="result-actions">
            <button type="button" class="btn btn-secondary" onClick={onAgain}>
              <Icon name="search" size={18} />
              {t(locale, 'result.again')}
            </button>
            <CopyButton
              locale={locale}
              text={resultAsText(locale, result, heading, reasons, lines)}
              label={t(locale, 'result.copy')}
            />
          </div>
        </div>
      </div>

      {result.registers.some((item) => item.status === 'manual') ? (
        <p class="notice" role="note">
          <Icon name="info" size={18} />
          <span>{t(locale, 'result.directNote')}</span>
        </p>
      ) : null}

      <div class="result-grid">
        <section class="card" aria-labelledby="card-heading">
          <h3 id="card-heading">{t(locale, 'card.title')}</h3>
          <dl class="meta-list">
            {lines.map((line) => (
              <div key={line.label}>
                <dt>{line.label}</dt>
                <dd>{line.value}</dd>
              </div>
            ))}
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
                <div class="finding-actions">
                  <a
                    href={safeRegisterUrl(item.sourceUrl, REGISTER_HOMES[item.source])}
                    rel="noopener noreferrer"
                    target="_blank"
                    class="link-arrow"
                  >
                    {t(locale, 'result.openRegister')}
                    <Icon name="external" size={16} />
                  </a>
                  {item.status === 'manual' && vatNumber ? (
                    <CopyButton
                      locale={locale}
                      text={vatNumber}
                      label={t(locale, 'result.copyNumber', { value: vatNumber })}
                      class="text-btn"
                    />
                  ) : null}
                </div>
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
