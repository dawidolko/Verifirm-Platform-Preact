# Verifirm: TODO

Work list for any coding agent or person. Read `AGENTS.md`, the README, [architecture](architecture.md), [data sources](data-sources.md) and [roadmap](roadmap.md) first. Tick a task only after its check passes.

## State (2026-12-31, v0.5.0)

The form explains wrong and unfinished numbers, results can be copied, home and the examples are shorter, the floating buttons keep off the text on phones. Details in the changelog.

## State (2026-12-02, v0.3.1)

Reviewed and rebuilt; 0.3.1 adds Polish data dictionaries, photo headers on every page and card rails. Live on `https://verifirm.dawidolko.pl` (GitHub Pages, HTTPS). Prerendered Preact pages in PL and EN with English slugs, browser-direct lookups for the VAT white list, KRS and GLEIF, Hono Worker (not deployed), daily GLEIF snapshot, axe, overflow, crawl and unit tests.

Owner actions left: create the `v0.3.1` tag; optionally deploy the keyless Worker (`cd worker && npx wrangler deploy`) and set `VITE_WORKER_URL` for the build so VIES is checked automatically; give the Patronite URL (`PATRONITE_URL` in `src/lib/support.ts` and `FUNDING.yml`), add a Cloudflare rate-limiting rule for the Worker.

Ideas: a /history page from stored snapshots, more registers (KRZ insolvency, once its terms allow), a print view of a result.

## Rules

- Code, docs and commit messages in English, Conventional Commits, no `Co-Authored-By` or "generated with" trailers.
- One multi-line header comment at the top of each source file, no comments inside function bodies.
- Every visible string in `lang/pl.json` and `lang/en.json`, same keys.
- Only real data from the sources in [data sources](data-sources.md). No source may need a key (the owner provides none); a source that cannot answer the browser gets a link to the register instead. Never commit or print a key.
- No new paid service, no account creation. Stage files by name, never force push, never skip a hook or weaken a test.
- One agent per repository at a time.

## References

- Structure, quality gates, deploy workflow, README shape: the public repository `dawidolko/ZbudujKompa`.
- Accessibility panel: `public/a11y/` (the same copy as in `dawidolko/CVForge-Platform`). Never claim it makes a site WCAG compliant.

## Tasks

### 1. Application

- [x] **Worker** (Hono on Cloudflare, written and tested, deployed by the owner) for KRS, VAT white list, VIES and GLEIF, keyless and optional, no search terms or personal data logged.
- [x] **Screens:** one search by NIP, KRS, REGON, VAT or LEI, bank account check, company card, verdict with a link to every source.

### 2. Quality

- [x] **Scripts.** `check:secrets`, `typecheck`, `lint`, `format:check`, `test`, `build` and `verify` all exist and pass.
- [x] **Tests.** Unit tests of the data jobs and Playwright tests of the main flows and both themes.
- [x] **Accessibility, WCAG 2.2 AA.** Landmarks, one h1, skip link, visible focus, full keyboard use (a table alternative for every map and chart), contrast, reduced motion, form labels, 360 px layout. An axe test passes on the main pages.
- [x] **SEO.** Title, description, canonical, hreflang PL and EN, Open Graph and Twitter image (1200 x 630), JSON-LD, `robots.txt`, `sitemap.xml`, `llms.txt`.
- [x] **Design.** Matches the Design section of the README, differs from the other apps, light and dark, reviewed on screenshots.

### 3. Support

- [x] **GitHub Sponsors** link in the footer and in a Support section, PL and EN.
- [ ] **Patronite.** (owner) Read from one `PATRONITE_URL` constant, hidden while empty. The owner gives the address; then add the `custom:` entry to `.github/FUNDING.yml`.

### 4. Publication

- [x] **Deploy workflow.** GitHub Pages behind the quality gates; the build output contains `CNAME`. A scheduled workflow refreshes the data.
- [x] **Go live.** Pages with the workflow source, custom domain `verifirm.dawidolko.pl`, HTTPS enforced, the live site checked.
- [x] **README** in the ZbudujKompa shape with a banner and real screenshots; `.docs/` and `CHANGELOG.md` up to date.
- [x] **Release.** Version bump, tag and GitHub release with user-facing notes.
