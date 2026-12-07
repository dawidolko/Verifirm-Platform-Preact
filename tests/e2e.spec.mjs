/*
 * End-to-end Playwright suite against the built dist/ output: axe-core WCAG 2.2 AA on every page,
 * language and theme, overflow and off-screen checks from 320 to 1440 px, a crawl of internal
 * links, Polish slug redirects, reciprocal hreflang, breadcrumbs that match their JSON-LD, CSP cleanliness, mobile drawer keyboard use,
 * pagination state in the URL and a direct-mode lookup against mocked registers. The rel check
 * skips the shared floating support button (public/support/), a byte-identical copy of the
 * master kept in the dawidolko profile repository.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from 'playwright';

const DIST_DIR = resolve('dist');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};
const SLUGS = ['', 'how-it-works', 'registers', 'examples', 'sources', 'support', 'accessibility'];
const REDIRECTS = {
  'jak-to-dziala': 'how-it-works',
  rejestry: 'registers',
  przyklady: 'examples',
  zrodla: 'sources',
  wsparcie: 'support',
  dostepnosc: 'accessibility',
};
const WIDTHS = [320, 360, 390, 768, 1024, 1440];

if (!existsSync(DIST_DIR)) throw new Error('dist/ is missing. Run npm run build first.');

function resolveFile(urlPath) {
  const safePath = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
  let filePath = join(DIST_DIR, safePath);
  if (existsSync(filePath) && statSync(filePath).isDirectory())
    filePath = join(filePath, 'index.html');
  return existsSync(filePath) && statSync(filePath).isFile() ? filePath : null;
}

function startStaticServer() {
  const server = createServer((req, res) => {
    const filePath = resolveFile((req.url || '/').split('?')[0]);
    if (!filePath) {
      res.writeHead(404, { 'Content-Type': MIME['.html'] });
      res.end(readFileSync(join(DIST_DIR, '404.html')));
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
    res.end(readFileSync(filePath));
  });
  return new Promise((done) => {
    server.listen(0, '127.0.0.1', () =>
      done({ server, baseUrl: `http://127.0.0.1:${server.address().port}` }),
    );
  });
}

function pathFor(locale, slug) {
  const prefix = locale === 'en' ? '/en' : '';
  return slug ? `${prefix}/${slug}/` : `${prefix}/`;
}

async function open(
  browser,
  baseUrl,
  path,
  { theme = 'light', width = 1280, height = 900, reduced = true } = {},
) {
  const context = await browser.newContext({
    viewport: { width, height },
    colorScheme: theme,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  await context.addInitScript((value) => localStorage.setItem('verifirm-theme', value), theme);
  const page = await context.newPage();
  const problems = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  await page.goto(`${baseUrl}${path}`, { waitUntil: 'networkidle' });
  return { context, page, problems };
}

async function axe(page, label) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .exclude('#a11y-panel, .a11y-toggle-btn, [class*="a11yp"]')
    .analyze();
  assert.equal(
    result.violations.length,
    0,
    `axe violations on ${label}: ${JSON.stringify(
      result.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
      null,
      2,
    )}`,
  );
}

async function testAxeEverywhere(browser, baseUrl) {
  for (const locale of ['pl', 'en']) {
    for (const theme of ['light', 'dark']) {
      for (const slug of SLUGS) {
        const { context, page, problems } = await open(browser, baseUrl, pathFor(locale, slug), {
          theme,
        });
        assert.equal(await page.locator('h1').count(), 1, `one h1 on ${locale}/${slug}`);
        await axe(page, `${locale}/${slug || 'home'} ${theme}`);
        assert.deepEqual(
          problems,
          [],
          `console problems on ${locale}/${slug}: ${problems.join(' | ')}`,
        );
        await context.close();
      }
    }
  }
}

async function testOverflow(browser, baseUrl) {
  for (const theme of ['light', 'dark']) {
    for (const width of WIDTHS) {
      for (const slug of SLUGS) {
        const { context, page } = await open(browser, baseUrl, pathFor('en', slug), {
          theme,
          width,
          height: 800,
        });
        const report = await page.evaluate(() => {
          const vw = window.innerWidth;
          const offenders = [];
          for (const node of document.querySelectorAll('body *')) {
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            if (
              node.closest(
                '.table-scroll, .carousel-track, #a11y-panel, [class*="a11yp"], .sr-only',
              )
            )
              continue;
            const rect = node.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            if (rect.right > vw + 1 || rect.left < -1)
              offenders.push(
                `${node.tagName}.${node.className} ${Math.round(rect.left)}-${Math.round(rect.right)}`,
              );
          }
          return {
            overflow: document.documentElement.scrollWidth - vw,
            offenders: offenders.slice(0, 5),
          };
        });
        assert.ok(
          report.overflow <= 0,
          `horizontal overflow ${report.overflow}px at ${width}px ${theme} /${slug}`,
        );
        assert.deepEqual(
          report.offenders,
          [],
          `elements outside viewport at ${width}px ${theme} /${slug}`,
        );
        await context.close();
      }
    }
  }
}

async function testCrawl(browser, baseUrl) {
  const { context, page } = await open(browser, baseUrl, '/');
  const seen = new Set();
  const queue = ['/', '/en/'];
  while (queue.length > 0) {
    const path = queue.pop();
    if (seen.has(path)) continue;
    seen.add(path);
    const response = await page.goto(`${baseUrl}${path}`, { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200, `internal link ${path} returned ${response.status()}`);
    const links = await page.$$eval('a[href]', (nodes) => nodes.map((n) => n.getAttribute('href')));
    for (const href of links) {
      if (!href || href.startsWith('#') || /^(https?:|mailto:)/.test(href)) continue;
      queue.push(href.split('#')[0]);
    }
    const externals = await page.$$eval('a[target="_blank"]', (nodes) =>
      nodes.filter((n) => !n.closest('.supb')).map((n) => n.getAttribute('rel') || ''),
    );
    for (const rel of externals)
      assert.ok(
        rel.includes('noopener') && rel.includes('noreferrer'),
        `external link rel on ${path}`,
      );
  }
  for (const [oldSlug, target] of Object.entries(REDIRECTS)) {
    for (const prefix of ['', '/en']) {
      await page.goto(`${baseUrl}${prefix}/${oldSlug}/`, { waitUntil: 'load' });
      await page.waitForURL(`**${prefix}/${target}/`, { timeout: 5000 });
    }
  }
  for (const locale of ['pl', 'en']) {
    for (const slug of SLUGS) {
      await page.goto(`${baseUrl}${pathFor(locale, slug)}`, { waitUntil: 'domcontentloaded' });
      const alternates = await page.$$eval('link[rel="alternate"][hreflang]', (nodes) =>
        Object.fromEntries(nodes.map((n) => [n.getAttribute('hreflang'), n.getAttribute('href')])),
      );
      const canonical = await page.$eval('link[rel="canonical"]', (n) => n.getAttribute('href'));
      assert.equal(
        canonical,
        alternates[locale],
        `canonical equals own hreflang on ${locale}/${slug}`,
      );
      const otherLocale = locale === 'pl' ? 'en' : 'pl';
      await page.goto(alternates[otherLocale].replace('https://verifirm.dawidolko.pl', baseUrl), {
        waitUntil: 'domcontentloaded',
      });
      const back = await page.$$eval('link[rel="alternate"][hreflang]', (nodes) =>
        Object.fromEntries(nodes.map((n) => [n.getAttribute('hreflang'), n.getAttribute('href')])),
      );
      assert.equal(back[locale], alternates[locale], `hreflang reciprocal for ${locale}/${slug}`);
    }
  }
  const missing = await page.goto(`${baseUrl}/no-such-page/`);
  assert.equal(missing.status(), 404);
  await context.close();
}

async function testBreadcrumbs(browser, baseUrl) {
  for (const path of ['/how-it-works/', '/en/sources/']) {
    const { context, page } = await open(browser, baseUrl, path);
    const { visible, listed } = await page.evaluate(() => {
      const graph = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(
        (node) => JSON.parse(node.textContent ?? '{}')['@graph'] ?? [],
      );
      const list = graph.find((item) => item['@type'] === 'BreadcrumbList');
      return {
        visible: [...document.querySelectorAll('.crumbs li')].map((item) =>
          item.textContent.trim(),
        ),
        listed: (list?.itemListElement ?? []).map((item) => item.name),
      };
    });
    assert.ok(visible.length > 1, `a visible breadcrumb on ${path}`);
    assert.deepEqual(visible, listed, `the breadcrumb on ${path} matches its BreadcrumbList`);
    await context.close();
  }
}

async function testDirectLookup(browser, baseUrl) {
  const { context, page } = await open(browser, baseUrl, '/en/');
  await page.route('https://wl-api.mf.gov.pl/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({
        result: {
          subject: {
            name: 'EXAMPLE TEST SA',
            nip: '5260250995',
            krs: '0000010681',
            regon: '012100784',
            statusVat: 'Czynny',
            residenceAddress: 'TEST STREET 1, WARSAW',
            registrationLegalDate: '1996-01-01',
            accountNumbers: ['58103015080000000503131332'],
          },
        },
      }),
    }),
  );
  await page.route('https://api-krs.ms.gov.pl/**', (route) =>
    route.fulfill({
      status: 404,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: '{}',
    }),
  );
  await page.route('https://api.gleif.org/**', (route) =>
    route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '{}' }),
  );
  await page.fill('#company-id', '5260250996');
  assert.equal(await page.locator('button[type="submit"]').isDisabled(), true);
  assert.ok(await page.locator('text=Invalid checksum').count());
  await page.click('text=Try an example');
  assert.ok(await page.locator('.api-pill', { hasText: 'Straight from your browser' }).count());
  await page.click('button[type="submit"]');
  await page.waitForSelector('#result-heading');
  assert.ok(await page.locator('.stamp-check, .stamp-clear').count());
  assert.ok(await page.locator('text=EXAMPLE TEST SA').count());
  assert.ok(await page.locator('text=Yes, the account is on the white list').count());
  assert.ok(await page.locator('.finding-list >> text=Check in the register').count());
  await axe(page, 'direct lookup result');
  await context.close();
}

async function testMobileMenu(browser, baseUrl) {
  const { context, page } = await open(browser, baseUrl, '/en/', { width: 390, height: 800 });
  const toggle = page.locator('#mobile-menu-toggle');
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  await page.waitForFunction(() => document.activeElement.closest('#mobile-nav') !== null, null, {
    timeout: 3000,
  });
  for (let i = 0; i < 12; i += 1) await page.keyboard.press('Tab');
  const inside = await page.evaluate(
    () =>
      document.activeElement === document.getElementById('mobile-menu-toggle') ||
      document.activeElement.closest('#mobile-nav') !== null,
  );
  assert.ok(inside, 'focus stays trapped while the drawer is open');
  await page.keyboard.press('Escape');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'mobile-menu-toggle');
  await context.close();
}

async function testPaginationAndSidebar(browser, baseUrl) {
  const { context, page } = await open(browser, baseUrl, '/en/examples/', { reduced: false });
  assert.equal(await page.locator('.case-card').count(), 5);
  await page.click('button[aria-label="Page 2"]');
  assert.ok(page.url().includes('page=2'));
  await page.selectOption('#page-size', '10');
  assert.ok(page.url().includes('size=10'));
  assert.equal(await page.locator('.case-card').count(), 10);
  await page.goto(`${baseUrl}/en/examples/?page=3&size=5`, { waitUntil: 'networkidle' });
  assert.equal(await page.locator('.case-card').count(), 2);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('.toc-desktop a[href="#cases"]');
  await page.waitForFunction(
    () =>
      document.querySelector('.toc-desktop a[aria-current="location"]')?.getAttribute('href') ===
      '#cases',
  );
  await context.close();
}

async function testThemeAndMotion(browser, baseUrl) {
  const { context, page } = await open(browser, baseUrl, '/en/', { reduced: true });
  await page.click('#theme-toggle');
  assert.equal(
    await page.evaluate(() => document.documentElement.getAttribute('data-theme')),
    'dark',
  );
  const hidden = await page.evaluate(
    () =>
      [...document.querySelectorAll('[data-reveal]')].filter(
        (n) => getComputedStyle(n).opacity !== '1',
      ).length,
  );
  assert.equal(hidden, 0, 'reduced motion shows all revealed blocks immediately');
  await context.close();
}

async function run() {
  const { server, baseUrl } = await startStaticServer();
  const browser = await chromium.launch();
  try {
    await testAxeEverywhere(browser, baseUrl);
    await testOverflow(browser, baseUrl);
    await testCrawl(browser, baseUrl);
    await testBreadcrumbs(browser, baseUrl);
    await testDirectLookup(browser, baseUrl);
    await testMobileMenu(browser, baseUrl);
    await testPaginationAndSidebar(browser, baseUrl);
    await testThemeAndMotion(browser, baseUrl);
    console.log(
      'Verifirm e2e suite passed: axe WCAG 2.2 AA, overflow 320-1440, crawl, redirects, hreflang, breadcrumbs, CSP, menu, pagination, direct lookup.',
    );
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
