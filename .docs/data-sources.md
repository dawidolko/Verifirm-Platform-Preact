# Data sources

Checked on 2026-11-30. Each source is checked again before v1.0.0: the endpoint, the rate limits, the terms and the attribution text.

| Source                                   | What it gives                           | Access               | Terms                     |
| ---------------------------------------- | --------------------------------------- | -------------------- | ------------------------- |
| KRS API (Ministry of Justice)            | Company register extracts               | Public, no key       | Public register           |
| VAT white list API (Ministry of Finance) | VAT status and registered bank accounts | Public, daily limits | Public register           |
| VIES (European Commission)               | EU VAT number validation                | Public, no key       | European Commission terms |
| GLEIF API                                | Legal Entity Identifiers worldwide      | Public, no key       | CC0                       |
| CEIDG API                                | Sole traders in Poland                  | Free token           | Public register           |

Refresh: live, on each search.

## Rules

- A source that needs a key is called only by a job or the Worker, never by the browser.
- Each job stays well inside the source's free limits and caches what it can.
- Each screen shows the source's attribution and the time of the last update.
