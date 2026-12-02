# worker

The edge API on Cloudflare Workers (Hono). Routes: `GET /api/health`, `GET /api/lookup?q=...&account=...`.

- Optional. Fixed upstream hosts only (VAT white list, KRS, VIES, GLEIF), no keys or secrets; input is validated by checksum before any call, so it is not an open proxy.
- Per-client rate limit (30 per minute per isolate; add a Cloudflare rate-limiting rule for a hard limit), origin allow list for CORS, 8 s upstream timeout, no logging (`observability` is off).
- Its only gain over the browser is VIES, which refuses requests from web pages; without the Worker the site links to VIES instead.
- Deploy (owner): `cd worker && npx wrangler deploy`, then set `VITE_WORKER_URL` at build time.
