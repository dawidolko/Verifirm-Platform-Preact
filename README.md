<p align="center">
  <img src="docs/readme/banner.webp" alt="Verifirm: check a company before you pay it" width="100%">
</p>

# Verifirm

**Check a company before you pay it.** One search across KRS, the Polish VAT white list, GLEIF LEI and EU VIES, all keyless, with a plain verdict (all clear, check this, stop, no confirmed match) and a link to every register.

[![Deploy](https://github.com/dawidolko/Verifirm-Platform-Preact/actions/workflows/deploy.yml/badge.svg)](https://github.com/dawidolko/Verifirm-Platform-Preact/actions/workflows/deploy.yml)
![WCAG 2.2 AA](https://img.shields.io/badge/WCAG-2.2%20AA%20tested-16A34A)
![License](https://img.shields.io/badge/License-MIT-green)

**[Live site](https://verifirm.dawidolko.pl/)** · [Polish](https://verifirm.dawidolko.pl/) · [English](https://verifirm.dawidolko.pl/en/) · [Sponsor](https://github.com/sponsors/dawidolko)

## Screenshots

| Home, light                                        | Home, dark                                       |
| -------------------------------------------------- | ------------------------------------------------ |
| ![Home, light](docs/readme/home-desktop-light.png) | ![Home, dark](docs/readme/home-desktop-dark.png) |

| Examples (mobile, light)                                      | Registers (mobile, dark)                                       |
| ------------------------------------------------------------- | -------------------------------------------------------------- |
| ![Examples on a phone](docs/readme/examples-mobile-light.png) | ![Registers on a phone](docs/readme/registers-mobile-dark.png) |

## Features

- One field for NIP, KRS, REGON, EU VAT or LEI with checksum validation in the browser, plus an optional bank account checked against the VAT white list. The field counts the characters while you type, calls a number wrong only when it is complete, and the check button always says what is missing.
- A NIP also leads to KRS: the white list gives the KRS number and KRS is asked by it. No entry there means "check this", never "all clear"; for a payer without a KRS number, such as a sole trader, the row says that KRS does not apply.
- Verdict stamp, company card, per-register findings with official links, change timeline. The whole result can be copied as text, and so can the number to paste into VIES.
- Works without a server or any key: the browser asks the VAT white list, KRS and GLEIF directly; VIES refuses requests from web pages, so the result links to it (the optional keyless Worker in `worker/` can query it instead).
- Pages: home (with a list of the registers and one example check per verdict), how it works, registers, twelve example checks with a filter by verdict that the address remembers, sources with image credits, support, accessibility statement. Polish at `/`, English at `/en/`, same English slugs.
- Private by design: no cookies, no analytics, no stored queries, no profiles of people.
- Section sidebar with scroll-spy, mobile drawer with focus trap, light and dark themes, reduced-motion support. On phones the floating buttons stand in the right corner and slide away while you read (`public/float-tuck.js`).

## Technology Stack

Preact, Vite, prerendered static HTML (preact-render-to-string), plain CSS, Hono on Cloudflare Workers (`worker/`), Vitest, Playwright and axe-core. The controls are native elements (text inputs, radio buttons, `details`), so no component library is loaded.

## Getting Started

```bash
npm install
npm run verify        # secrets, types, lint, format, unit tests, build
npm run test:e2e      # axe, overflow, crawl, menu, form, lookup, filter (needs dist/)
npm run fetch:data    # refresh data/gleif-poland.json
```

No API keys are needed. Optional: deploy the keyless Worker (`cd worker && npx wrangler deploy`) and build with `VITE_WORKER_URL=https://<worker-url>` so VIES is checked automatically.

## Data Sources

| Source                               | Gives                             | Access                                       |
| ------------------------------------ | --------------------------------- | -------------------------------------------- |
| KRS (Ministry of Justice)            | Entity, legal form, seat, capital | Open API, direct from the browser            |
| VAT white list (Ministry of Finance) | VAT status, registered accounts   | Open API, direct from the browser            |
| VIES (European Commission)           | EU VAT validity                   | Link to the register, or the optional Worker |
| GLEIF                                | LEI records, daily snapshot       | CC0, direct from the browser                 |

The hero photograph is CC0 (Wikimedia Commons, Cybularny), see `data/credits.json`.

## Accessibility

axe-core runs with WCAG 2.2 AA rules on every page, language and theme, plus overflow checks from 320 to 1440 px. The accessibility panel is a reading aid, not proof of compliance.

## Project Structure

`src/` app, `worker/` edge API, `scripts/` build and data jobs, `data/` snapshots and credits, `tests/`, `.docs/` plans and TODO.

## Support

[GitHub Sponsors](https://github.com/sponsors/dawidolko) (monthly or one-time) or [Buy Coffee](https://buycoffee.to/dawidolko) (one-time, BLIK or card). A Patronite link is added when the address is known.

## License

[MIT](LICENSE) © [Dawid Olko](https://dawidolko.pl). Data belongs to the official registers.

## Author

**Dawid Olko**, Fullstack / AI Developer

[Website](https://dawidolko.pl) · [Portfolio](https://olkodawid.dawidolko.pl) · [CV](https://cv.dawidolko.pl) · [LinkedIn](https://www.linkedin.com/in/dawidolko/) · [GitHub](https://github.com/dawidolko)
