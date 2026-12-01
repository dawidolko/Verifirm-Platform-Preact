/*
 * Data job: reads the number of Polish entities with an LEI code from the public GLEIF API
 * (CC0 data, no key) and writes data/gleif-poland.json. The job fails when the API changes
 * shape, so a build never ships invented or malformed numbers.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const USER_AGENT = 'Verifirm/1.0 (+https://github.com/dawidolko/Verifirm-Platform-Preact)';
const BASE = 'https://api.gleif.org/api/v1/lei-records';
const OUTPUT = resolve('data/gleif-poland.json');

async function fetchTotal(extraFilter) {
  const url = new URL(BASE);
  url.searchParams.set('filter[entity.legalAddress.country]', 'PL');
  if (extraFilter) url.searchParams.set(extraFilter.key, extraFilter.value);
  url.searchParams.set('page[size]', '1');
  const response = await fetch(url, {
    headers: { Accept: 'application/vnd.api+json', 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`GLEIF answered HTTP ${response.status}`);
  const body = await response.json();
  const total = body?.meta?.pagination?.total;
  const published = body?.meta?.goldenCopy?.publishDate;
  if (!Number.isInteger(total) || total <= 0) throw new Error('GLEIF total is missing or invalid');
  if (typeof published !== 'string' || Number.isNaN(Date.parse(published))) {
    throw new Error('GLEIF golden copy date is missing or invalid');
  }
  return { total, published };
}

const all = await fetchTotal();
const issued = await fetchTotal({ key: 'filter[registration.status]', value: 'ISSUED' });

if (issued.total > all.total) throw new Error('Issued count exceeds the total count');

const snapshot = {
  source: 'GLEIF API',
  sourceUrl: 'https://www.gleif.org/en/lei-data/gleif-api',
  fetchedAt: new Date().toISOString(),
  goldenCopyPublishedAt: all.published,
  polishLeiTotal: all.total,
  polishLeiIssued: issued.total,
  license: 'CC0 1.0',
};

mkdirSync(dirname(OUTPUT), { recursive: true });
writeFileSync(OUTPUT, `${JSON.stringify(snapshot, null, 2)}\n`);
console.log(
  `GLEIF snapshot written: ${snapshot.polishLeiTotal} Polish LEI records (${snapshot.polishLeiIssued} issued).`,
);
