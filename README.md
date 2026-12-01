# Verifirm

> 🔎 **Check a company before you pay it**

Verifirm answers the questions to ask before paying an invoice or signing a contract with a company you do not know. Does it exist and is it active, who is on its board, is its VAT number valid, and is the bank account on the invoice the one it registered with the tax office. One search brings the answers from the official registers together, with a link to each source.

![Status](https://img.shields.io/badge/status-planning-orange) ![Version](https://img.shields.io/badge/version-0.1.0-blue) ![Preact](https://img.shields.io/badge/Preact-2f3b52) ![Hono on Cloudflare Workers](https://img.shields.io/badge/Hono_on_Cloudflare_Workers-2f3b52) ![License](https://img.shields.io/badge/License-MIT-green)

**Status:** planning. This release (v0.1.0) holds the plan, the structure and the data sources; the application is built in the next releases. Planned address: [verifirm.dawidolko.pl](https://verifirm.dawidolko.pl).

---

## 🎯 Planned Features

- **One search** by NIP, KRS, REGON, EU VAT number or LEI
- **Account check**: is the bank account on the invoice on the Polish VAT white list for that company
- **Company card**: status, address, board and representation rules, share capital and recent changes
- **EU VAT check** for companies from any EU country (VIES)
- **Private by design**: lookups are live and nothing is stored; no profile of any person is built

## 🌍 Poland First, Then Everywhere

Polish registers are read in full. Any EU company can be checked through VIES, and companies worldwide through the LEI register.

## 📡 Data Sources

| Source                                   | What it gives                           | Access               | Terms                     |
| ---------------------------------------- | --------------------------------------- | -------------------- | ------------------------- |
| KRS API (Ministry of Justice)            | Company register extracts               | Public, no key       | Public register           |
| VAT white list API (Ministry of Finance) | VAT status and registered bank accounts | Public, daily limits | Public register           |
| VIES (European Commission)               | EU VAT number validation                | Public, no key       | European Commission terms |
| GLEIF API                                | Legal Entity Identifiers worldwide      | Public, no key       | CC0                       |
| CEIDG API                                | Sole traders in Poland                  | Free token           | Public register           |

Data refresh: **live, on each search**. Every screen names its source and the time of the last update. The terms of each source are checked again before launch.

The jobs read these keys from the environment (GitHub Actions secrets and Worker secrets). Their names are in `.env.example`; no value is ever committed.

- `CEIDG_API_TOKEN`

## 🏗️ Architecture

The registers do not allow calls from a browser, so a Cloudflare Worker queries them, applies rate limits and returns one combined answer. It caches answers for a short time and logs no search terms and no personal data.

## 🛠️ Technology Stack

| Area      | Choice                                                         |
| --------- | -------------------------------------------------------------- |
| Front end | Preact with Vite, TypeScript                                   |
| Edge API  | Hono on Cloudflare Workers (free plan)                         |
| Styling   | Vanilla Extract                                                |
| Hosting   | GitHub Pages for the front end, Cloudflare Workers for the API |

## 🎨 Design

A trust check: a calm document layout, a big verdict stamp (all clear, check this, stop) and a timeline of the company's changes.

## 📁 Project Structure

```
Verifirm-Platform-Preact/
├── .docs/                 Architecture, data sources and roadmap notes
├── .github/FUNDING.yml    GitHub Sponsors button
├── data/                  Static reference snapshots (JSON), committed
├── docs/readme/           Banner and screenshots for this README
├── lang/                  pl.json and en.json, every visible string
├── public/                Static files served as they are
├── scripts/fetch/         Scheduled jobs that warm the cache and build snapshots
├── src/                   The front end
├── worker/                The edge API: proxy, cache and rate limits for the keyed sources
├── .env.example           Names of the keys (values live in the Worker's secrets)
├── AGENTS.md              Rules for coding agents working in this repository
├── CHANGELOG.md
├── CNAME                  verifirm.dawidolko.pl
└── LICENSE
```

## 🗺️ Roadmap

- [x] **v0.1.0**: plan, data sources, structure
- [ ] **v0.2.0**: data jobs and the first snapshots in `data/`
- [ ] **v0.3.0**: the main screens in Polish and English
- [ ] **v0.4.0**: accessibility pass, tests, SEO
- [ ] **v1.0.0**: public launch at [verifirm.dawidolko.pl](https://verifirm.dawidolko.pl)

## 🔗 Related Projects

- **[Rollcall](https://rollcall.dawidolko.pl)**: how representatives vote
- **[Ratepulse](https://ratepulse.dawidolko.pl)**: currencies and gold

## 💖 Support

Verifirm will be free, without ads and without tracking. If you want to help keep it running, you can support the work through [GitHub Sponsors](https://github.com/sponsors/dawidolko).

## 📄 License

MIT, see [LICENSE](LICENSE). The data belongs to its sources and is used under their terms listed above.

## 👨‍💻 Author

**Dawid Olko**: [dawidolko.pl](https://dawidolko.pl) · [GitHub](https://github.com/dawidolko)
