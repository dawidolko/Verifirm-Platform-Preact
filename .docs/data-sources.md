# Data sources

Checked on 2026-11-30. Each source is checked again before v1.0.0: the endpoint, the rate limits, the terms and the attribution text.

| Source                                   | What it gives                           | Access               | Terms                     |
| ---------------------------------------- | --------------------------------------- | -------------------- | ------------------------- |
| KRS API (Ministry of Justice)            | Company register extracts               | Public, no key       | Public register           |
| VAT white list API (Ministry of Finance) | VAT status and registered bank accounts | Public, daily limits | Public register           |
| VIES (European Commission)               | EU VAT number validation                | Public, no key       | European Commission terms |
| GLEIF API                                | Legal Entity Identifiers worldwide      | Public, no key       | CC0                       |

Refresh: live, on each search. Every source is keyless; CEIDG was removed in 0.3.1 because its API needs a token. VIES refuses browser requests, so without the optional Worker the result links to it.

## Rules

- A source that needs a key is called only by a job or the Worker, never by the browser.
- Each job stays well inside the source's free limits and caches what it can.
- Each screen shows the source's attribution and the time of the last update.

## Language of the data

Registers answer in Polish capitals (KRS legal forms such as `SPÓŁKA AKCYJNA`), Polish words (`Czynny`, `Zwolniony`) or English codes (GLEIF `ACTIVE`). The company card never shows these raw: `src/lib/dictionaries.ts` maps them to keys in `lang/pl.json` and `lang/en.json` (`legalForm.*`, `vatStatus.*`, `entity.*`) and formats share capital with `Intl.NumberFormat` for the page language. An unknown value falls back to the register's wording in sentence case. Company names and addresses stay exactly as the register gives them.
