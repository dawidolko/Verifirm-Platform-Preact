/*
 * End-to-end Playwright suite against the built dist/ output: axe-core WCAG 2.2 AA on every page,
 * language and theme, overflow and off-screen checks from 320 to 1440 px, a crawl of internal
 * links, Polish slug redirects, reciprocal hreflang, breadcrumbs that match their JSON-LD, CSP cleanliness,
 * mobile drawer keyboard use, the messages of the form fields, a direct-mode lookup against mocked
 * registers with the actions of the result, the verdict filter with its state in the URL, the
 * section list and the floating buttons on phones. The rel check skips the shared floating support button (public/support/), a byte-identical copy of the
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
            if (node.closest('#a11y-panel, [class*="a11yp"], .sr-only')) continue;
            const rect = node.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            if (
              rect.width > 1 &&
              /hidden|auto|scroll|clip/.test(style.overflowX) &&
              node.scrollWidth > node.clientWidth + 1
            )
              offenders.push(`${node.tagName}.${node.className} cuts its content`);
            if (node.closest('.table-scroll') && !node.matches('.table-scroll')) continue;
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

const CORS = { 'access-control-allow-origin': '*' };
const WHITE_LIST_SUBJECT = {
  name: 'EXAMPLE TEST SA',
  nip: '5260250995',
  krs: '0000010681',
  regon: '012100784',
  statusVat: 'Czynny',
  residenceAddress: 'TEST STREET 1, WARSAW',
  registrationLegalDate: '1996-01-01',
  accountNumbers: ['58103015080000000503131332'],
};

const KRS_ENTRY = {
  odpis: { dane: { dzial1: { danePodmiotu: { nazwa: 'EXAMPLE TEST SA' } } } },
};

async function mockRegisters(page, subject, krsEntry = null) {
  const asked = [];
  await page.route('https://wl-api.mf.gov.pl/**', (route) => {
    asked.push(route.request().url());
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: CORS,
      body: JSON.stringify({ result: { subject } }),
    });
  });
  for (const [pattern, entry] of [
    ['https://api-krs.ms.gov.pl/**', krsEntry],
    ['https://api.gleif.org/**', null],
  ]) {
    await page.route(pattern, (route) => {
      asked.push(route.request().url());
      return route.fulfill({
        status: entry ? 200 : 404,
        contentType: 'application/json',
        headers: CORS,
        body: JSON.stringify(entry ?? {}),
      });
    });
  }
  return asked;
}

async function testFormFields(browser, baseUrl) {
  const { context, page } = await open(browser, baseUrl, '/en/');
  const asked = await mockRegisters(page, WHITE_LIST_SUBJECT);
  const id = page.locator('#company-id');
  const account = page.locator('#bank-account');
  const idNote = page.locator('#company-id-status');
  const submit = page.locator('button[type="submit"]');
  const focused = () => page.evaluate(() => document.activeElement?.id);

  await submit.click();
  assert.match(await idNote.textContent(), /Enter a company number/);
  assert.equal(await focused(), 'company-id', 'an empty form moves the focus to the number');
  await axe(page, 'empty form after submit');

  await id.pressSequentially('52602');
  assert.equal(await idNote.textContent(), '', 'no error while the number is typed');
  assert.equal(await id.getAttribute('aria-invalid'), null);
  assert.match(await page.locator('#company-id-hint').textContent(), /Digits so far: 5/);
  await page.keyboard.press('Enter');
  assert.match(await idNote.textContent(), /not a complete number/);
  assert.equal(await id.getAttribute('aria-invalid'), 'true');

  await id.fill('5260250996');
  assert.match(await idNote.textContent(), /Invalid checksum/);
  assert.equal(await submit.isEnabled(), true, 'the check button always answers');
  await submit.click();
  assert.equal(await focused(), 'company-id');
  await axe(page, 'form with a wrong number');

  await page.click('button[aria-label="Clear the company number"]');
  assert.equal(await id.inputValue(), '');
  assert.equal(await focused(), 'company-id');

  await id.fill('0001234567');
  assert.match(await idNote.textContent(), /Format valid.*KRS \(0001234567\)/s);
  assert.doesNotMatch(await idNote.textContent(), /Checksum/);

  await account.fill('6110901014');
  await submit.click();
  assert.match(await page.locator('#bank-account-status').textContent(), /26 digits.*has 10/);
  assert.equal(await focused(), 'bank-account');

  await id.fill('5493006MHB84DD0ZWV18');
  await account.fill('PL58103015080000000503131332');
  assert.equal(await page.locator('text=We cannot compare the account').count(), 1);
  assert.deepEqual(asked, [], 'a wrong or unfinished form asks no register');
  assert.equal(await page.locator('#result').count(), 0);
  await context.close();
}

async function testDirectLookup(browser, baseUrl) {
  const { context, page } = await open(browser, baseUrl, '/en/');
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseUrl });
  const asked = await mockRegisters(page, WHITE_LIST_SUBJECT, KRS_ENTRY);
  await page.click('text=Try an example');
  assert.ok(await page.locator('#company-id-status', { hasText: 'Checksum valid' }).count());
  assert.ok(await page.locator('.api-pill', { hasText: 'Straight from your browser' }).count());
  await page.click('button[type="submit"]');
  await page.waitForSelector('#result-heading');
  assert.equal(await page.locator('.result .stamp-clear').count(), 1);
  assert.equal(await page.locator('.finding-list >> text=Not found').count(), 0);
  assert.ok(
    asked.some((url) => url.includes('/OdpisAktualny/0000010681?')),
    'KRS is asked by the number from the white list',
  );
  assert.ok(await page.locator('text=EXAMPLE TEST SA').count());
  assert.ok(await page.locator('text=Yes, the account is on the white list').count());
  assert.ok(await page.locator('.finding-list >> text=Check in the register').count());
  await axe(page, 'direct lookup result');

  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  await page.click('button:has-text("Copy the number PL5260250995")');
  await page.waitForSelector('.finding-list button:has-text("Copied")');
  assert.equal(await clipboard(), 'PL5260250995');
  await page.click('button:has-text("Copy the result")');
  await page.waitForSelector('.result-actions button:has-text("Copied")');
  const copied = await clipboard();
  for (const part of [
    'EXAMPLE TEST SA',
    'NIP: 5260250995',
    'Yes, the account is on the white list',
  ])
    assert.ok(copied.includes(part), `the copied result holds "${part}"`);

  await page.click('text=Check another company');
  await page.waitForFunction(() => document.activeElement?.id === 'company-id');
  assert.equal(await page.locator('#result').count(), 0);
  assert.equal(await page.inputValue('#company-id'), '');
  assert.equal(await page.inputValue('#bank-account'), '');
  assert.ok(
    await page.evaluate(() => {
      const { top, bottom } = document.getElementById('company-id').getBoundingClientRect();
      return top >= 0 && bottom <= window.innerHeight;
    }),
    'the empty field is on the screen',
  );
  await context.close();
}

async function testLookupWithoutMatch(browser, baseUrl) {
  const { context, page } = await open(browser, baseUrl, '/en/');
  await mockRegisters(page, null);
  await page.fill('#company-id', '5493006MHB84DD0ZWV18');
  await page.fill('#bank-account', 'PL58103015080000000503131332');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#result-heading');
  assert.equal(
    await page.textContent('#result-heading'),
    'No confirmed match for 5493006MHB84DD0ZWV18',
  );
  assert.ok(await page.locator('.meta-list >> text=Not compared with the white list').count());
  await axe(page, 'lookup without a match');
  await context.close();
}

async function testKrsRow(browser, baseUrl) {
  const cases = [
    { subject: WHITE_LIST_SUBJECT, stamp: 'check', status: 'Not found' },
    { subject: { ...WHITE_LIST_SUBJECT, krs: null }, stamp: 'clear', status: 'Does not apply' },
  ];
  for (const { subject, stamp, status } of cases) {
    const { context, page } = await open(browser, baseUrl, '/en/');
    await mockRegisters(page, subject);
    await page.fill('#company-id', '5260250995');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#result-heading');
    assert.equal(await page.locator(`.result .stamp-${stamp}`).count(), 1, `verdict: ${status}`);
    assert.equal(
      await page.textContent('.finding-list li:first-child .badge'),
      status,
      'the KRS row',
    );
    await axe(page, `result with KRS: ${status}`);
    await context.close();
  }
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

async function testVerdictFilter(browser, baseUrl) {
  const { context, page } = await open(browser, baseUrl, '/en/examples/');
  const rows = page.locator('.case-row');
  const checked = () => page.locator('input[name="verdict"]:checked').getAttribute('value');
  assert.equal(await rows.count(), 12, 'all cases are listed at the start');
  const counts = await page.$$eval('.choice', (nodes) =>
    nodes.map((node) => [
      node.querySelector('input').value,
      Number(node.querySelector('.choice-count').textContent),
    ]),
  );
  assert.equal(counts.length, 5);
  let sum = 0;
  for (const [value, count] of counts) {
    await page.check(`input[name="verdict"][value="${value}"]`);
    assert.equal(await rows.count(), count, `${value} lists as many cases as it announces`);
    if (value === 'all') continue;
    sum += count;
    assert.equal(await page.locator(`.case-row .stamp-${value}`).count(), count);
    assert.ok(page.url().includes(`?verdict=${value}`));
    assert.match(await page.textContent('.case-count'), new RegExp(`Showing ${count} of 12`));
  }
  assert.equal(sum, 12, 'every case has exactly one verdict');
  await page.focus('input[name="verdict"]:checked');
  await page.keyboard.press('ArrowRight');
  assert.equal(await checked(), 'all', 'arrow keys move between the choices');
  assert.ok(!page.url().includes('verdict='));
  await page.goto(`${baseUrl}/en/examples/?verdict=check#cases`, { waitUntil: 'networkidle' });
  assert.equal(await checked(), 'check');
  assert.equal(await rows.count(), counts.find(([value]) => value === 'check')[1]);
  await axe(page, 'filtered examples');
  await page.goto(`${baseUrl}/en/examples/?page=3&size=5`, { waitUntil: 'networkidle' });
  assert.equal(await rows.count(), 12, 'an address of the old pages still shows the cases');
  await context.close();
}

async function testSectionList(browser, baseUrl) {
  const { context, page } = await open(browser, baseUrl, '/en/how-it-works/', {
    reduced: false,
    width: 1440,
  });
  const current = (href) =>
    page.waitForFunction(
      (target) =>
        document.querySelector('.toc-desktop a[aria-current="location"]')?.getAttribute('href') ===
        target,
      href,
      { timeout: 5000 },
    );
  await page.click('.toc-desktop a[href="#privacy"]');
  await current('#privacy');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await current('#steps');
  await context.close();
}

async function testFloatingButtons(browser, baseUrl) {
  for (const reduced of [true, false]) {
    const { context, page } = await open(browser, baseUrl, '/en/', {
      width: 390,
      height: 800,
      reduced,
    });
    const boxes = () =>
      page.$$eval('.supb__toggle, .a11yp__toggle', (nodes) =>
        nodes.map((node) => {
          const { left, right, top, width } = node.getBoundingClientRect();
          return { left, right, top, width };
        }),
      );
    const settle = () => page.waitForTimeout(400);
    const scrollTo = async (top) => {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
      await settle();
    };
    const start = await boxes();
    assert.equal(start.length, 2);
    assert.ok(
      start.every((box) => box.left > 300 && box.right <= 390 && box.top < 800),
      'on a phone the buttons stand in the right corner',
    );
    await scrollTo(1200);
    assert.ok(
      (await boxes()).every((box) => box.top >= 800 && box.width === 48),
      'they leave the screen while the page is read',
    );
    await scrollTo(1000);
    assert.ok(
      (await boxes()).every((box) => box.top < 800),
      'they come back on the way up',
    );
    await scrollTo(1600);
    await page.focus('.a11yp__toggle');
    await settle();
    assert.ok(
      (await boxes()).every((box) => box.top < 800),
      'they come back for the keyboard',
    );
    await page.click('.supb__toggle');
    const panel = await page.locator('.supb__panel').boundingBox();
    assert.ok(panel.x >= 0 && panel.x + panel.width <= 390, 'the panel opens inside the screen');
    await page.keyboard.press('Escape');
    await scrollTo(1e6);
    const covered = await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('.supb__toggle, .a11yp__toggle')].map((node) =>
        node.getBoundingClientRect(),
      );
      return [...document.querySelectorAll('.footer-bottom p, .footer-bottom a, .footer-support a')]
        .filter((node) => {
          const box = node.getBoundingClientRect();
          return buttons.some(
            (button) =>
              box.right > button.left &&
              box.left < button.right &&
              box.bottom > button.top &&
              box.top < button.bottom,
          );
        })
        .map((node) => node.textContent.trim());
    });
    assert.deepEqual(covered, [], 'the end of the page stays clear of the buttons');
    await page.setViewportSize({ width: 1280, height: 800 });
    await settle();
    assert.ok(
      (await boxes()).every((box) => box.left === 16),
      'on a computer they stand on the left as before',
    );
    await context.close();
  }
}

async function testThemeAndMotion(browser, baseUrl) {
  const { context, page } = await open(browser, baseUrl, '/en/', { reduced: true });
  await page.click('#theme-toggle');
  assert.equal(
    await page.evaluate(() => document.documentElement.getAttribute('data-theme')),
    'dark',
  );
  await context.close();
  for (const reduced of [true, false]) {
    const { context: plain, page: home } = await open(browser, baseUrl, '/en/', { reduced });
    const faded = await home.$$eval('main .sidebar-content *, .next-steps *', (nodes) =>
      nodes.filter((node) => getComputedStyle(node).opacity !== '1').map((node) => node.className),
    );
    assert.deepEqual(faded, [], 'nothing below the hero waits for scrolling to appear');
    await plain.close();
  }
}

async function run() {
  const { server, baseUrl } = await startStaticServer();
  const browser = await chromium.launch();
  try {
    await testAxeEverywhere(browser, baseUrl);
    await testOverflow(browser, baseUrl);
    await testCrawl(browser, baseUrl);
    await testBreadcrumbs(browser, baseUrl);
    await testFormFields(browser, baseUrl);
    await testDirectLookup(browser, baseUrl);
    await testLookupWithoutMatch(browser, baseUrl);
    await testKrsRow(browser, baseUrl);
    await testMobileMenu(browser, baseUrl);
    await testVerdictFilter(browser, baseUrl);
    await testSectionList(browser, baseUrl);
    await testFloatingButtons(browser, baseUrl);
    await testThemeAndMotion(browser, baseUrl);
    console.log(
      'Verifirm e2e suite passed: axe WCAG 2.2 AA, overflow 320-1440, crawl, redirects, hreflang, breadcrumbs, CSP, menu, form messages, direct lookup, verdict filter, section list, floating buttons.',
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
