# Changelog

## Unreleased

- Support has two choices, GitHub Sponsors and Buy Coffee. The empty place kept for a Patronite link is gone, together with its texts.

## 0.5.0 (2026-12-31)

A form that explains itself, a result you can pass on, and shorter pages.

- The check button always works. With an empty, short or wrong number it says what is wrong at the field and moves the cursor there; no register is asked. Before, it was grey without a reason.
- A number is no longer called wrong while you type it. The field counts the characters and judges only a complete number, or one you have left.
- Ten digits that start with 00 are read as a KRS number. Numbers above 0001000000, given to newer companies, were refused as a NIP with a bad checksum.
- KRS and foreign VAT numbers say "format valid", because they have no checksum we could compute.
- Each field has its own clear button, and one large button starts the check. When the account cannot be compared (an LEI or a foreign VAT number), the form says so.
- "All clear" no longer stands next to "not found". When the white list gives a KRS number that KRS does not know, the verdict is "check this" with that reason. For a payer without a KRS number, such as a sole trader, the KRS row says "does not apply".
- Result: "Check another company" empties the form and goes back to it, "Copy the result" copies everything as text, and the VIES row copies the VAT number to paste there. When nothing is found, the heading names the number instead of "company with no name".
- Home: the registers are one list with the way each is reached, and the examples show one case per verdict. The two sideways rails, which hid most of their cards, are gone, and so is the block that listed the registers again. The GLEIF snapshot stays on the Sources page and its number in the hero.
- Examples: all twelve cases on one page with a filter by verdict; the address keeps the choice. Old addresses with page numbers still open the list.
- Phones: the steps, the next pages and the footer take less height. The support and accessibility buttons stand in the right corner and slide away while you scroll down.
- The section list goes back to the first section at the top of the page. Blocks no longer fade in while scrolling.

## 0.4.2 (2026-12-26)

New pictures for shared links.

- Shared links have a new picture: the page itself above a band with the logo, the name and the address.

## 0.4.1 (2026-12-25)

Small fixes.

- The update notice fits a phone: the words and the close button on one row, "Refresh" over the full width below, so nothing runs out of the box at 320 px.
- The support button hides while the accessibility panel is open, so the two no longer stand on each other.

## 0.4.0 (2026-12-07)

- Support: the footer has a support block with GitHub Sponsors and Buy Coffee as two equal buttons, the header has a heart "Support" pill (heart only from 960 to 1199 px) that opens a small panel with both options, the menu drawer ends with the same two options, the support page adds a Buy Coffee card, the shared floating support button sits above the accessibility button, and `.github/FUNDING.yml` lists both links. The GitHub Sponsors line left the footer's Project column, since the support block carries it.
- Installable app: per-language web app manifests (`manifest.webmanifest` in Polish replaces `site.webmanifest`, `manifest-en.webmanifest` for `/en/`, each page links its own) with 192, 512 and maskable icons, a hand-written service worker (pages and data network-first, hashed `/assets/` files cache-first, register APIs never touched, a cache name stamped with the build version), an update notice and a footer "Install app" button shown only when the browser offers installation.
- The footer keeps 8rem of room at the bottom up to 1360 px so the floating buttons never cover its links. The header already stayed on one line at every width; the pill keeps it so.

- The home photo carries a specimen result slip: the example stamp pressed onto a paper sheet with three ruled register rows. The four live figures sit in one ruled strip instead of four separate boxes.
- Inner pages drop the repeated photo and the eyebrow that only repeated the menu label; their three figures sit in a summary slip, with the example stamp where the page had one.
- Register details, the company card and the GLEIF snapshot read like an extract: label column, ruled rows, and a bar with the issued and other LEI counts so the snapshot card has no empty bottom.
- Comparison, checksum and source tables stack into labelled blocks on phones instead of squeezing three columns into 390 px.
- Form: inputs and buttons share the 44 px height, the empty status line no longer leaves a gap, the buttons form an even grid and the disabled check button reads as inactive instead of faded. The identifier placeholder fits a phone.
- Fixed: the support cards were laid out in one row (a flex rule meant for wrappers hit the card), finding rows wrapped their badges unevenly, the footer rule ran past the content edge, the "what next" cards pushed short texts down, and the example cards had a stray coloured top bar next to the stamp.
- Metric-matched local fallbacks for both web fonts, so the swap does not move the layout.

### Earlier (2026-12-03)

- Type with an idea: Source Serif 4 for titles, as on a register extract, and Public Sans, a typeface made for government services, for everything else; both self-hosted.
- The language and theme switches form one toolbar of equal 44 px cells; square-cut corners (3 px controls, 6 px cards) replace the rounded pills; labels are in sentence case and only stamps keep capitals.
- The pagination select draws its own chevron with room around it; the accessibility panel uses the site's teal.
- `llms.txt` lists every page as a titled link.

## 0.3.1 (2026-12-02)

Polish language audit, a richer interface and a keyless register set.

### Removed

- CEIDG (sole traders): its API needs a token and the project uses no keys. The register, its finding texts, statuses, example case and the `CEIDG_API_TOKEN` setting are gone from the code, the Worker, the README, the TODO and `.env.example`. The example "sole trader struck off" is replaced by "LEI code of an inactive entity".
- Every "not connected yet / needs a key" message. VIES, which refuses requests from web pages, now has the status `manual` ("Sprawdź w rejestrze" / "Check in the register") with a link to the register; the optional keyless Worker can still query it.

### Fixed

- The Polish version no longer uses "Worker", "API", "proxy", "CORS" or a secret's name in visible text; it speaks of "nasz serwer pośredniczący", "interfejs" and "klucz dostępu". The English copy follows the same plain wording.
- Register data on the company card is read through dictionaries (`src/lib/dictionaries.ts`): KRS legal forms in sentence case in Polish and translated in English, VAT statuses ("Czynny podatnik VAT" / "Active VAT taxpayer"), entity statuses from KRS, GLEIF and CEIDG, and share capital formatted per locale ("3 937 072 437,00 zł").
- A register answer without a known status code showed the raw word "found"; it now reads "Znaleziono wpis w rejestrze".
- The photo credit (title, licence, use) is shown in the page language.

### New

- Every inner page opens with the dark photo header and three figures that count up (registers, verdicts, LEI entities from the GLEIF snapshot, test results), with an example verdict stamp on the photo where it fits; the hero image is preloaded on every page.
- Home page card rails for the five registers and all twelve example checks: scroll-snap, previous/next buttons in the heading row that switch off at the ends, Left/Right arrows on the focused rail, swipe, no smooth scroll under `prefers-reduced-motion`.
- Example check cards with a compact verdict stamp, a coloured top edge per verdict and a status badge per register; the Examples page shows them in a responsive grid.

### Changed

- Direct mode is the normal state: the search widget says "Prosto z przeglądarki" in a neutral note instead of a warning, and the status panel lists the Worker only when one is configured.
- Register counts follow `REGISTERS` (four registers, three straight from the browser); the Open Graph image, the README banner and `llms.txt` name the four registers.
- The e2e overflow check skips cards that sit inside a horizontal rail (page overflow is still asserted), and the direct-mode checks use the new wording.

## 0.3.0 (2026-12-02)

Review of the 0.2.0 work and a full rebuild of the front end.

### Fixed in the Worker and the validators

- VIES answers with a service error code (for example `MS_MAX_CONCURRENT_REQ`) were reported as an invalid VAT number; they are now an unavailable register.
- A NIP that is missing from the VAT white list was ignored by the verdict and could produce "All clear"; it is now a warning.
- The all-zero NIP passed the checksum; it is rejected.
- A sole trader's home address (`residenceAddress`) could be returned; it is returned only for entities with a KRS number. Board members, partners and representatives are never read.
- The rate-limit map grew without bound; it is now pruned and capped. Over-long input is rejected before any upstream call, and an invalid search term is no longer echoed back.
- Registers are queried in parallel (previously one after another), with an 8 s timeout and no redirects; KRS falls back to the register of associations; adapters rewritten without duplication.
- Worker observability is switched off in `wrangler.toml`; `X-Content-Type-Options` and `Cache-Control: no-store` are set on every API answer.

### New

- Prerendered static pages (Preact + preact-render-to-string, hydrated in the browser) for seven pages in two languages; Polish at `/`, English at `/en/`, English slugs for both, redirect pages for old Polish slugs.
- Hero with a CC0 photograph of Warsaw's business district (AVIF, WebP, JPEG in three widths), a search widget, an example verdict stamp and four live tiles from a real GLEIF snapshot.
- Browser-direct mode: without a Worker the page queries the VAT white list, KRS and GLEIF straight from the browser and labels VIES and CEIDG "not connected"; the "API not connected yet" state is always visible.
- Sections with widgets, section sidebar with scroll-spy, paginated Examples page (state in the URL), FAQ, source status, image credits, accessibility statement, next-steps strips, back to top.
- Reveal-on-scroll, count-up tiles, stamp animation and cross-document view transitions, all off under `prefers-reduced-motion`.
- Daily data job `scripts/fetch/gleif-stats.mjs` and the scheduled workflow `refresh-data.yml`; stale snapshots are labelled.
- Strict Content-Security-Policy meta (no inline script except one hashed theme script, no `unsafe-eval`), `og-default.png`, generated sitemap with hreflang, `llms.txt`.
- Tests: Worker hardening, routes and language coverage, and an e2e suite (axe on every page, language and theme; overflow 320-1440 px; crawl; redirects; hreflang; menu focus trap; pagination; direct lookup).

### Changed

- Vanilla Extract removed in favour of one plain CSS file; the stack is Preact, Vite and Hono.

## 0.2.0 (2026-12-01)

- Implemented the Hono Cloudflare Worker (`worker/src/`) for KRS, Ministry of Finance VAT white list, EU VIES, GLEIF LEI and optional CEIDG (`CEIDG_API_TOKEN`), with per-IP rate limiting, strict CORS, verdict calculation and zero logging of queries or personal data.
- Implemented official identifier and bank account checksum validation (`src/lib/identifiers.ts`) for NIP, KRS, REGON (9 and 14 digits), EU VAT, ISO 17442 LEI and Polish NRB/IBAN.
- Built the bilingual (PL/EN) Preact + Vite + Vanilla Extract frontend with single search, bank account check, verdict stamp, company card, change timeline, direct links to every register, clear "not connected yet" state before Worker deployment, accessibility panel (`public/a11y/`), SEO assets (`robots.txt`, `sitemap.xml`, `llms.txt`, `og-image.svg`), and GitHub Sponsors / `PATRONITE_URL` support wiring.
- Added quality gates (`check:secrets`, `typecheck`, `lint`, `format:check`, `test:unit`, `test:e2e` with Playwright + axe WCAG 2.2 AA, `verify`) and GitHub Pages deploy workflow.

## 0.1.0 (2026-11-30)

- The plan: features, data sources with their terms, architecture, technology stack, design direction and roadmap.
- The repository structure, the domain (verifirm.dawidolko.pl) and the GitHub Sponsors button.
