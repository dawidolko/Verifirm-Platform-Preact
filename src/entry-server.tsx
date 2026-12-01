/*
 * Server entry used by scripts/postbuild.mjs to prerender every route and locale to static HTML.
 */
import { renderToString } from 'preact-render-to-string';
import { App } from './App';
import type { Locale, PageId } from './lib/routes';

export { INDEXED_PAGES, LOCALES, pagePath, pageUrl, redirectEntries, SITE_URL } from './lib/routes';
export { buildHead, themeInitScript } from './lib/seo';

export function renderPage(locale: Locale, page: PageId): string {
  return renderToString(<App locale={locale} page={page} />);
}
