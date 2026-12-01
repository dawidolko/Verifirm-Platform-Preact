/*
 * Single place for deployment-time configuration of the Verifirm front end.
 * WORKER_URL stays empty until the Cloudflare Worker is deployed; while empty the UI shows the
 * "API not connected yet" state and queries only the registers that allow browser calls.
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
