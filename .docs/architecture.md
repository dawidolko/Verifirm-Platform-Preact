# Architecture

The registers do not allow calls from a browser, so a Cloudflare Worker queries them, applies rate limits and returns one combined answer. It caches answers for a short time and logs no search terms and no personal data.

## Stack

- **Front end:** Preact with Vite, TypeScript
- **Edge API:** Hono on Cloudflare Workers (free plan)
- **Styling:** Vanilla Extract
- **Hosting:** GitHub Pages for the front end, Cloudflare Workers for the API
