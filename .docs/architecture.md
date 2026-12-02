# Architecture

The registers do not allow calls from a browser, so a Cloudflare Worker queries them, applies rate limits and returns one combined answer. It caches answers for a short time and logs no search terms and no personal data.

## Stack

- **Front end:** Preact with Vite, TypeScript
- **Edge API:** Hono on Cloudflare Workers (free plan)
- **Styling:** Vanilla Extract
- **Hosting:** GitHub Pages for the front end, Cloudflare Workers for the API

## As built (v0.3.1)

- Static prerendered pages: `vite build` (client), `vite build --ssr` (server bundle), `scripts/postbuild.mjs` renders every route and locale, writes 404, redirects, sitemap and llms.txt.
- Lookups: with `WORKER_URL` empty the browser runs `worker/src/registers.ts` directly against registers that allow CORS (VAT white list, KRS, GLEIF); VIES blocks browsers, so its row has the status `manual` and a link to the register. With a Worker URL the same code runs at the edge and queries VIES too. No register needs a key; CEIDG was dropped in 0.3.1 because its API needs a token.
- Verdict logic lives in `worker/src/verdict.ts` and is shared by both paths.
- Privacy: no cookies, no analytics, no logs; natural persons are never profiled.
