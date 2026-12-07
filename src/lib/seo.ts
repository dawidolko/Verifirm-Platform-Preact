/*
 * Per-page head tags for the prerendered Verifirm pages: title, description, canonical,
 * hreflang pairs, Open Graph, Twitter card, JSON-LD, the web app manifest of the page's
 * language and the Content-Security-Policy meta.
 * The home page carries WebSite, Person, WebApplication and an FAQPage built from the
 * visible questions; inner pages carry a BreadcrumbList from the same trail as the visible
 * breadcrumb. Every JSON-LD block goes through serializeJsonLd.
 */
import { createHash } from 'node:crypto';
import { breadcrumbTrail } from './breadcrumbs';
import { DIRECT_REGISTER_ORIGINS, WORKER_URL } from './config';
import { FAQ_ITEMS } from './faq';
import { t, type MessageKey } from './i18n';
import { serializeJsonLd } from './json-ld';
import { INDEXED_PAGES, pageUrl, SITE_URL, type Locale, type PageId } from './routes';

const OG_IMAGE = `${SITE_URL}/og-default.png`;

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function workerOrigin(): string {
  try {
    return WORKER_URL ? new URL(WORKER_URL).origin : '';
  } catch {
    return '';
  }
}

export const THEME_INIT_SOURCE =
  "(function(){var d=document.documentElement;d.classList.add('js');var s=null;try{s=localStorage.getItem('verifirm-theme')}catch(e){}var m=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;d.setAttribute('data-theme',(s||(m?'dark':'light'))==='dark'?'dark':'light')})();";

export function themeInitScript(): string {
  return `<script>${THEME_INIT_SOURCE}</script>`;
}

export function contentSecurityPolicy(): string {
  const hash = createHash('sha256').update(THEME_INIT_SOURCE).digest('base64');
  const connect = ["'self'", ...DIRECT_REGISTER_ORIGINS, workerOrigin()].filter(Boolean).join(' ');
  return [
    "default-src 'self'",
    `script-src 'self' 'sha256-${hash}'`,
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src ${connect}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

export function manifestPath(locale: Locale): string {
  return locale === 'en' ? '/manifest-en.webmanifest' : '/manifest.webmanifest';
}

function pageKey(id: PageId, suffix: 'title' | 'description'): MessageKey {
  return `meta.${id}.${suffix}` as MessageKey;
}

const AUTHOR = {
  '@type': 'Person',
  '@id': 'https://dawidolko.pl/#person',
  name: 'Dawid Olko',
  url: 'https://dawidolko.pl',
  jobTitle: 'Fullstack / AI Developer',
  sameAs: ['https://github.com/dawidolko'],
};

function homeGraph(locale: Locale, base: Record<string, unknown>): Record<string, unknown>[] {
  return [
    {
      '@type': 'WebSite',
      name: 'Verifirm',
      url: pageUrl(locale, 'home'),
      inLanguage: locale,
      description: t(locale, pageKey('home', 'description')),
      publisher: { '@id': AUTHOR['@id'] },
    },
    AUTHOR,
    {
      ...base,
      '@type': 'WebApplication',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      browserRequirements: 'Requires JavaScript',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'PLN' },
      author: { '@id': AUTHOR['@id'] },
    },
    {
      '@type': 'FAQPage',
      inLanguage: locale,
      mainEntity: FAQ_ITEMS.map((item) => ({
        '@type': 'Question',
        name: t(locale, `faq.${item}.q` as MessageKey),
        acceptedAnswer: { '@type': 'Answer', text: t(locale, `faq.${item}.a` as MessageKey) },
      })),
    },
  ];
}

function breadcrumbList(locale: Locale, id: PageId): Record<string, unknown>[] {
  const trail = breadcrumbTrail(locale, id);
  if (trail.length < 2) return [];
  return [
    {
      '@type': 'BreadcrumbList',
      itemListElement: trail.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: `${SITE_URL}${crumb.path}`,
      })),
    },
  ];
}

function jsonLd(locale: Locale, id: PageId): string {
  const base = {
    inLanguage: locale,
    url: pageUrl(locale, id),
    name: t(locale, pageKey(id, 'title')),
    description: t(locale, pageKey(id, 'description')),
  };
  let page: Record<string, unknown>[];
  if (id === 'home') {
    page = homeGraph(locale, base);
  } else if (id === 'sources') {
    page = [
      {
        ...base,
        '@type': 'Dataset',
        license: 'https://creativecommons.org/publicdomain/zero/1.0/',
        creator: { '@type': 'Organization', name: 'Global Legal Entity Identifier Foundation' },
        isBasedOn: 'https://api.gleif.org/',
      },
    ];
  } else {
    page = [{ ...base, '@type': 'WebPage', isPartOf: { '@type': 'WebSite', url: SITE_URL } }];
  }
  return serializeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [...page, ...breadcrumbList(locale, id)],
  });
}

export function buildHead(locale: Locale, id: PageId): string {
  const title = escapeAttr(t(locale, pageKey(id, 'title')));
  const description = escapeAttr(t(locale, pageKey(id, 'description')));
  const canonical = pageUrl(locale, id);
  const lines: string[] = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy()}" />`,
    '<meta name="referrer" content="strict-origin-when-cross-origin" />',
    `<link rel="manifest" href="${manifestPath(locale)}" />`,
  ];
  if (id === 'not-found') {
    lines.push('<meta name="robots" content="noindex" />');
  } else {
    lines.push(`<link rel="canonical" href="${canonical}" />`);
    if (INDEXED_PAGES.includes(id)) {
      lines.push(
        `<link rel="alternate" hreflang="pl" href="${pageUrl('pl', id)}" />`,
        `<link rel="alternate" hreflang="en" href="${pageUrl('en', id)}" />`,
        `<link rel="alternate" hreflang="x-default" href="${pageUrl('pl', id)}" />`,
      );
    }
  }
  lines.push(
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="Verifirm" />',
    `<meta property="og:locale" content="${locale === 'pl' ? 'pl_PL' : 'en_GB'}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta property="og:image" content="${OG_IMAGE}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${escapeAttr(t(locale, 'og.alt'))}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${OG_IMAGE}" />`,
  );
  if (id !== 'not-found') {
    lines.push(
      '<link rel="preload" as="image" type="image/avif" href="/img/hero-800.avif" imagesrcset="/img/hero-480.avif 480w, /img/hero-800.avif 800w, /img/hero-1200.avif 1200w" imagesizes="(min-width: 60rem) 40vw, 100vw" fetchpriority="high" />',
      `<script type="application/ld+json">${jsonLd(locale, id)}</script>`,
    );
  }
  return lines.join('\n    ');
}
