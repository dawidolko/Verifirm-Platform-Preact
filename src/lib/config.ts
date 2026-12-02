/*
 * Single place for deployment-time configuration of the Verifirm front end.
 * WORKER_URL stays empty unless the optional keyless Cloudflare Worker is deployed; while empty
 * the browser queries KRS, the VAT white list and GLEIF itself and VIES stays a link.
 */

export const WORKER_URL: string = (
  (import.meta.env.VITE_WORKER_URL as string | undefined) ?? ''
).replace(/\/+$/, '');

export const DIRECT_REGISTER_ORIGINS: readonly string[] = [
  'https://wl-api.mf.gov.pl',
  'https://api-krs.ms.gov.pl',
  'https://api.gleif.org',
];

export const BROWSER_SKIPPED_REGISTERS = ['vies'] as const;

export const SNAPSHOT_REFRESH_DAYS = 1;
