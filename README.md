<p align="center">
  <a href="https://verifirm.dawidolko.pl/"><img src="public/og-image.svg" alt="Verifirm — Check a company before you pay it: KRS, Polish VAT white list, VIES, GLEIF and CEIDG" width="100%"></a>
</p>

# Verifirm

> 🔎 **Check a company before you pay it**

**Verifirm** answers the questions to ask before paying an invoice or signing a contract with a company you do not know. Does it exist and is it active, is its VAT number valid, and is the bank account on the invoice on the Polish VAT white list. One search brings official registers together with a direct link to each source — live, with zero logging.

[![Deploy](https://github.com/dawidolko/Verifirm-Platform-Preact/actions/workflows/deploy.yml/badge.svg)](https://github.com/dawidolko/Verifirm-Platform-Preact/actions/workflows/deploy.yml)
![Preact](https://img.shields.io/badge/Preact-10-673ab8)
![Hono Worker](https://img.shields.io/badge/Hono-Cloudflare%20Workers-2f3b52)
![Vanilla Extract](https://img.shields.io/badge/Vanilla%20Extract-CSS-2f3b52)
![WCAG 2.2 AA](https://img.shields.io/badge/WCAG%202.2-AA-16A34A)
![License](https://img.shields.io/badge/License-MIT-green)

**[Live site](https://verifirm.dawidolko.pl/)** · [Screenshots](#️-screenshots) · [Getting started](#-getting-started)

---

## 🎯 Features

- **One search** with automatic format detection and official checksum validation: NIP, KRS, REGON (9/14), EU VAT, ISO 17442 LEI
- **Bank account check**: Polish NRB/IBAN MOD 97 check plus live VAT white list verification via the Worker
- **Verdict stamp & company card**: transparent `All clear` / `Check this` / `Stop` verdict, company details, change timeline and direct links to every register
- **Private by design**: lookups are live and nothing is logged or stored
- **Bilingual & accessible**: Polish and English, light and dark themes, sticky section sidebar, mobile menu drawer, WCAG 2.2 AA verified with axe-core

---

## 🖼️ Screenshots

| Home page — light theme                                          | Home page — dark theme                                         |
| ---------------------------------------------------------------- | -------------------------------------------------------------- |
| ![Verifirm home page in light theme](docs/readme/home-light.png) | ![Verifirm home page in dark theme](docs/readme/home-dark.png) |

---

## 📡 Data Sources

| Source                                   | What it gives                           | Access               | Terms                     |
| ---------------------------------------- | --------------------------------------- | -------------------- | ------------------------- |
| KRS API (Ministry of Justice)            | Company register extracts               | Public, no key       | Public register           |
| VAT white list API (Ministry of Finance) | VAT status and registered bank accounts | Public, daily limits | Public register           |
| VIES (European Commission)               | EU VAT number validation                | Public, no key       | European Commission terms |
| GLEIF API                                | Legal Entity Identifiers worldwide      | Public, no key       | CC0                       |
| CEIDG API                                | Sole traders in Poland                  | `CEIDG_API_TOKEN`    | Public register           |

---

## 🛠️ Getting Started

```bash
npm install
npm run verify
npm run test:e2e
```

To connect the Cloudflare Worker (`worker/`), deploy with `wrangler deploy`, set `CEIDG_API_TOKEN` as a Worker secret if desired, and set `VITE_API_URL` for the front end.

---

## 🔗 Related Projects

- **[Rollcall](https://rollcall.dawidolko.pl)**: how representatives vote
- **[Ratepulse](https://ratepulse.dawidolko.pl)**: currencies and gold

## 💖 Support

Verifirm is free, without ads and without tracking. If you want to help keep it running, you can support the work through [GitHub Sponsors](https://github.com/sponsors/dawidolko).

## 📄 License

MIT, see [LICENSE](LICENSE). Data belongs to its respective official public registers.

## 👨‍💻 Author

**Dawid Olko**: [dawidolko.pl](https://dawidolko.pl) · [GitHub](https://github.com/dawidolko)
