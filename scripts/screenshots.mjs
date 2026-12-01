/*
 * Takes full-page screenshots of every page in both themes at desktop and phone widths from a
 * running copy of the site and prints console errors. Usage:
 * node scripts/screenshots.mjs <baseUrl> <outputDir> [locale] [pages,comma,separated]
 */
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';

const [baseUrl = 'http://127.0.0.1:4173', outDir = 'docs/readme', locale = 'en', only] =
  process.argv.slice(2);
const PAGES = ['', 'how-it-works', 'registers', 'examples', 'sources', 'support', 'accessibility'];
const SIZES = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };

mkdirSync(resolve(outDir), { recursive: true });
const selected = only ? only.split(',') : PAGES;
const browser = await chromium.launch();
const problems = [];

for (const [sizeName, viewport] of Object.entries(SIZES)) {
  for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({
      viewport,
      colorScheme: theme,
      reducedMotion: 'reduce',
      deviceScaleFactor: 1,
    });
    await context.addInitScript((value) => localStorage.setItem('verifirm-theme', value), theme);
    const page = await context.newPage();
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning')
        problems.push(`${message.type()}: ${message.text()}`);
    });
    page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
    for (const slug of selected) {
      const prefix = locale === 'en' ? '/en' : '';
      await page.goto(`${baseUrl}${prefix}/${slug}${slug ? '/' : ''}`, {
        waitUntil: 'networkidle',
      });
      const name = `${slug || 'home'}-${sizeName}-${theme}.png`;
      await page.screenshot({ path: join(resolve(outDir), name), fullPage: true });
    }
    await context.close();
  }
}
await browser.close();
if (problems.length > 0) console.log([...new Set(problems)].join('\n'));
console.log('Screenshots written to', resolve(outDir));
