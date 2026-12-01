# Changelog

## 0.2.0 (2026-12-01)

- Implemented the Hono Cloudflare Worker (`worker/src/`) for KRS, Ministry of Finance VAT white list, EU VIES, GLEIF LEI and optional CEIDG (`CEIDG_API_TOKEN`), with per-IP rate limiting, strict CORS, verdict calculation and zero logging of queries or personal data.
- Implemented official identifier and bank account checksum validation (`src/lib/identifiers.ts`) for NIP, KRS, REGON (9 and 14 digits), EU VAT, ISO 17442 LEI and Polish NRB/IBAN.
- Built the bilingual (PL/EN) Preact + Vite + Vanilla Extract frontend with single search, bank account check, verdict stamp, company card, change timeline, direct links to every register, clear "not connected yet" state before Worker deployment, accessibility panel (`public/a11y/`), SEO assets (`robots.txt`, `sitemap.xml`, `llms.txt`, `og-image.svg`), and GitHub Sponsors / `PATRONITE_URL` support wiring.
- Added quality gates (`check:secrets`, `typecheck`, `lint`, `format:check`, `test:unit`, `test:e2e` with Playwright + axe WCAG 2.2 AA, `verify`) and GitHub Pages deploy workflow.

## 0.1.0 (2026-11-30)

- The plan: features, data sources with their terms, architecture, technology stack, design direction and roadmap.
- The repository structure, the domain (verifirm.dawidolko.pl) and the GitHub Sponsors button.
