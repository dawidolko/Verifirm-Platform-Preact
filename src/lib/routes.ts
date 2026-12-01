/*
 * Route table for Verifirm: one English slug set for both languages (Polish at the root,
 * English under /en/), plus the redirect table for Polish slugs that used to be guessed.
 */

export type Locale = 'pl' | 'en';

export type PageId =
  | 'home'
  | 'how-it-works'
  | 'registers'
  | 'examples'
  | 'sources'
  | 'support'
  | 'accessibility'
  | 'not-found';

export const SITE_URL = 'https://verifirm.dawidolko.pl';
export const LOCALES: readonly Locale[] = ['pl', 'en'];

export const INDEXED_PAGES: readonly PageId[] = [
  'home',
  'how-it-works',
  'registers',
  'examples',
  'sources',
  'support',
  'accessibility',
];

const SLUGS: Record<PageId, string> = {
  home: '',
  'how-it-works': 'how-it-works',
  registers: 'registers',
  examples: 'examples',
  sources: 'sources',
  support: 'support',
  accessibility: 'accessibility',
  'not-found': '404',
};

export const POLISH_REDIRECTS: Readonly<Record<string, PageId>> = {
  'jak-to-dziala': 'how-it-works',
  rejestry: 'registers',
  przyklady: 'examples',
  zrodla: 'sources',
  wsparcie: 'support',
  dostepnosc: 'accessibility',
};

export function pagePath(locale: Locale, id: PageId): string {
  const prefix = locale === 'en' ? '/en' : '';
  const slug = SLUGS[id];
  return slug ? `${prefix}/${slug}/` : `${prefix}/`;
}

export function pageUrl(locale: Locale, id: PageId): string {
  return `${SITE_URL}${pagePath(locale, id)}`;
}

export function parsePath(pathname: string): { locale: Locale; id: PageId } | null {
  const clean = pathname.replace(/index\.html$/, '').replace(/\/+$/, '');
  const english = clean === '/en' || clean.startsWith('/en/');
  const rest = english ? clean.slice(3) : clean;
  const slug = rest.replace(/^\/+/, '');
  const locale: Locale = english ? 'en' : 'pl';
  for (const id of INDEXED_PAGES) {
    if (SLUGS[id] === slug) return { locale, id };
  }
  return null;
}

export function localeFromPath(pathname: string): Locale {
  return pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'pl';
}

export function redirectEntries(): { from: string; to: string }[] {
  const entries: { from: string; to: string }[] = [];
  for (const locale of LOCALES) {
    for (const [oldSlug, id] of Object.entries(POLISH_REDIRECTS)) {
      const prefix = locale === 'en' ? '/en' : '';
      entries.push({ from: `${prefix}/${oldSlug}/`, to: pagePath(locale, id) });
    }
  }
  return entries;
}
