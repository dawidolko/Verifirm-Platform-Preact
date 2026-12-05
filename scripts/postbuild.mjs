/*
 * Post-build step: prerenders every route and locale to static HTML with the server bundle,
 * writes the 404 page, the redirect pages for Polish slugs, sitemap.xml and llms.txt, and
 * copies CNAME and the image credits into dist/ so GitHub Pages keeps verifirm.dawidolko.pl.
 * A sitemap lastmod is the date of the last commit that touched the pages, or the GLEIF
 * snapshot date on the sources page when that is newer.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { replaceOnce } from './lib/inject.mjs';

const DIST = resolve('dist');
const SSR_ENTRY = resolve('.ssr/entry-server.js');

if (!existsSync(join(DIST, 'index.html')))
  throw new Error('dist/index.html is missing. Run vite build first.');
if (!existsSync(SSR_ENTRY))
  throw new Error('.ssr/entry-server.js is missing. Run the SSR build first.');
if (!existsSync(resolve('CNAME'))) throw new Error('CNAME file is missing at repository root.');

const server = await import(pathToFileURL(SSR_ENTRY).href);
const template = readFileSync(join(DIST, 'index.html'), 'utf8');

function write(relative, content) {
  const target = join(DIST, relative);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

function pageHtml(locale, page) {
  const steps = [
    ['<html lang="pl"', `<html lang="${locale}"`],
    ['<!--head-->', server.buildHead(locale, page)],
    ['<!--theme-->', server.themeInitScript()],
    ['<!--app-->', server.renderPage(locale, page)],
  ];
  return steps.reduce((html, [marker, content]) => replaceOnce(html, marker, content), template);
}

function routeFile(path) {
  return path.endsWith('/') ? `${path.slice(1)}index.html` : `${path.slice(1)}/index.html`;
}

for (const locale of server.LOCALES) {
  for (const page of server.INDEXED_PAGES) {
    write(routeFile(server.pagePath(locale, page)), pageHtml(locale, page));
  }
}

write('404.html', pageHtml('pl', 'not-found'));

function redirectHtml(to) {
  const target = `${server.SITE_URL}${to}`;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Redirecting to ${target}</title>
    <meta name="robots" content="noindex" />
    <meta http-equiv="refresh" content="0; url=${to}" />
    <link rel="canonical" href="${target}" />
  </head>
  <body>
    <p><a href="${to}">${target}</a></p>
  </body>
</html>
`;
}

for (const entry of server.redirectEntries()) {
  write(routeFile(entry.from), redirectHtml(entry.to));
}

const today = new Date().toISOString().slice(0, 10);

function contentDate() {
  try {
    const date = execFileSync('git', ['log', '-1', '--format=%cs', '--', 'lang', 'src'], {
      encoding: 'utf8',
    }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : today;
  } catch {
    return today;
  }
}

const pagesDate = contentDate();
const snapshotDate = JSON.parse(
  readFileSync(resolve('data/gleif-poland.json'), 'utf8'),
).fetchedAt.slice(0, 10);
const lastmod = (page) =>
  page === 'sources' && snapshotDate > pagesDate ? snapshotDate : pagesDate;
const urls = [];
for (const page of server.INDEXED_PAGES) {
  for (const locale of server.LOCALES) {
    const alternates = server.LOCALES.map(
      (alt) =>
        `    <xhtml:link rel="alternate" hreflang="${alt}" href="${server.pageUrl(alt, page)}" />`,
    );
    alternates.push(
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${server.pageUrl('pl', page)}" />`,
    );
    urls.push(
      `  <url>\n    <loc>${server.pageUrl(locale, page)}</loc>\n    <lastmod>${lastmod(page)}</lastmod>\n${alternates.join('\n')}\n  </url>`,
    );
  }
}
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`,
);

const pageLines = server.INDEXED_PAGES.flatMap((page) =>
  server.LOCALES.map(
    (locale) =>
      `- [${page} (${locale === 'pl' ? 'Polish' : 'English'})](${server.pageUrl(locale, page)})`,
  ),
);
write(
  'llms.txt',
  `# Verifirm\n\n> Check a company before you pay it. One search across KRS (Ministry of Justice), the Polish VAT white list (Ministry of Finance), GLEIF LEI and EU VIES, all keyless. Queries are never stored.\n\n## Pages\n\n${pageLines.join('\n')}\n\n## Notes\n\n- Polish pages live at the root, English pages under /en/, with the same English slugs.\n- Results are a snapshot of public registers, not legal advice.\n- [Source code](https://github.com/dawidolko/Verifirm-Platform-Preact)\n`,
);

copyFileSync(resolve('CNAME'), join(DIST, 'CNAME'));
copyFileSync(resolve('data/credits.json'), join(DIST, 'credits.json'));
rmSync(resolve('.ssr'), { recursive: true, force: true });
console.log('Prerendered pages, redirects, sitemap and llms.txt written to dist/.');
