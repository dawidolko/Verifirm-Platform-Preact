/*
 * Renders docs/readme/banner.png from a small HTML card that uses the licensed hero photograph.
 * Run with: node scripts/make-banner.mjs
 *
 * The picture of shared links (public/og-default.png) is not drawn here: standard/share in
 * github.com/dawidolko/dawidolko photographs the site and adds the band.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const photo = `data:image/jpeg;base64,${readFileSync(resolve('public/img/hero-800.jpg')).toString('base64')}`;
const html = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;display:flex;background:#0b1d1a;color:#f3efe4;font-family:Georgia,'Iowan Old Style',serif;overflow:hidden}
.copy{flex:1;padding:64px 56px;display:flex;flex-direction:column;justify-content:center}
.eyebrow{font:800 20px system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#7fe3c8;margin-bottom:20px}
h1{font-size:72px;line-height:1.05;margin:0 0 28px}
p{font:26px/1.4 system-ui,sans-serif;color:#c4d1cc;margin:0 0 32px}
.stamp{display:inline-flex;align-self:flex-start;gap:14px;padding:16px 24px;border:3px solid #2f8a61;background:#e2f3e9;color:#0d4a2f;border-radius:12px;transform:rotate(-1.5deg);font:700 28px Georgia,serif;letter-spacing:.05em;text-transform:uppercase}
.photo{width:430px;background:url(${photo}) center/cover}
</style><div class="copy"><div class="eyebrow">Verifirm</div><h1>Check a company before you pay it</h1><p>KRS, VAT white list, GLEIF and VIES in one search.</p><div class="stamp">All clear</div></div><div class="photo"></div>`;

mkdirSync(resolve('docs/readme'), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.screenshot({ path: resolve('docs/readme/banner.png') });
await browser.close();
console.log('Wrote docs/readme/banner.png');
