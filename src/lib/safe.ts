/*
 * Defensive helpers for rendering data that arrives from an API: only https links to known
 * register hosts are ever used as href values.
 */

const ALLOWED_HOSTS = new Set([
  'wyszukiwarka-krs.ms.gov.pl',
  'www.podatki.gov.pl',
  'ec.europa.eu',
  'search.gleif.org',
  'aplikacja.ceidg.gov.pl',
]);

export function safeRegisterUrl(candidate: string, fallback: string): string {
  try {
    const url = new URL(candidate);
    if (url.protocol === 'https:' && ALLOWED_HOSTS.has(url.hostname)) return url.href;
  } catch {
    return fallback;
  }
  return fallback;
}

export function formatDateTime(iso: string, locale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 16);
  return new Intl.DateTimeFormat(locale === 'pl' ? 'pl-PL' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatDate(iso: string, locale: string): string {
  const date = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat(locale === 'pl' ? 'pl-PL' : 'en-GB', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(date);
}

export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale === 'pl' ? 'pl-PL' : 'en-GB').format(value);
}
