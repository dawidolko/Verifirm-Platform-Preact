# worker

The edge API on Cloudflare Workers (Hono). Routes: `GET /api/health`, `GET /api/lookup?q=...&account=...`.

- Fixed upstream hosts only (VAT white list, KRS, VIES, GLEIF, CEIDG); input is validated by checksum before any call, so it is not an open proxy.
- Per-client rate limit (30 per minute per isolate; add a Cloudflare rate-limiting rule for a hard limit), origin allow list for CORS, 8 s upstream timeout, no logging (`observability` is off).
- Secret `CEIDG_API_TOKEN` enables CEIDG; without it that register is reported as not connected.
- Deploy (owner): `cd worker && npx wrangler deploy`, then set `VITE_WORKER_URL` at build time.
