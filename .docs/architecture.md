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
- Verdict logic lives in `worker/src/verdict.ts` and is shared by both paths. The first rule that matches wins: `stop` for an account that is not on the white list or a register that reports a discrepancy; `check` for a warning, or no entry in one register while another confirms; `incomplete` when no register confirms; `check` when a register failed while another confirmed; otherwise `clear`. The statuses `manual` and `not_applicable` never count.
- KRS after a NIP: the white list gives the KRS number and `queryRegisters` asks KRS by it in its second pass. A 404 is then `not_found` with the summary `krs_number_unknown`. When the white list knows the payer but gives no KRS number, KRS is not asked and its row is `not_applicable`.
- Privacy: no cookies, no analytics, no logs; natural persons are never profiled.

## Controls

- **No component library.** What the pages need is native: text inputs, a radio group (`VerdictFilter.tsx`), `details` for the questions and buttons. The headless libraries for React would need `preact/compat` and their own code on every page, more than they would replace here. Look at this again if a select menu, a date picker or a combobox is needed.
- **Form fields:** `src/lib/field-status.ts` decides what a field says. `typing` counts the characters, `valid`, `checksum` and `length` are final. A field is settled when the reader leaves it or asks for the check; only then is a short number an error. The submit button is never disabled: it settles both fields, moves the focus to the first wrong one and sends no request.
- **Result:** `ResultPanel.tsx` builds the same lines for the company card and for the copied text, so the two cannot differ. `CopyButton.tsx` announces the outcome.
- **Examples:** the filter keeps its state in `?verdict=`; an unknown value or an old `?page=` address shows all cases.
- **Section list:** `useScrollSpy` marks the section in view, and the first one whenever the reader is above it.

## Installable app

- **Manifests:** `public/manifest.webmanifest` (Polish, `start_url` `/`) and `public/manifest-en.webmanifest` (English, `start_url` `/en/`), both with `id` and `scope` `/`, standalone display, the dark ink theme colour and the 192, 512 and maskable 512 icons. `buildHead` in `src/lib/seo.ts` links the manifest of the page's language in every prerendered page; switching language is a full page load, so no client code swaps it.
- **Service worker:** `public/sw.js`, hand-written. Pages, `credits.json` and every other same-origin file are fetched network-first, so a reader always gets the latest deploy and snapshot; the cached copy is used only offline, and an offline navigation without a cached copy falls back to the start page of its language. Files under `/assets/` with a content hash in the name are served cache-first. Cross-origin requests (KRS, the VAT white list, GLEIF, the optional Worker) are never touched. The install step caches `/`, `/en/`, `pwa.js`, the support button and `float-tuck.js`. `.tools/scripts/stamp-sw.mjs` runs at the end of `npm run build`, stamps the commit SHA (a timestamp locally) into the cache name and strips the header comments of `sw.js` and `pwa.js`; an activated worker deletes older Verifirm caches.
- **Helper:** `public/pwa.js` registers the worker, shows an update notice (`.pwa-toast`, styled in `base.css`, kept clear of the floating buttons in the bottom-left corner) when a new deploy is waiting, and sets `<html data-pwa>` to `prompt` or `ios`, which shows the footer install button. The CSP's `'self'` (`default-src` and `script-src`) already covers the worker, the manifest and the support button's stylesheet.

## Support placements

- Links live in `src/lib/support.ts` (GitHub Sponsors, Buy Coffee; Patronite stays hidden while empty).
- Footer: `src/components/SupportLinks.tsx`, a block with both links as equal outlined buttons (`data-support="sponsors"` and `"coffee"`).
- Header: `src/components/NavSupport.tsx`, a heart pill before the language and theme toolbar that opens `#nav-support-panel` on mouse hover, keyboard focus or a click; Escape, an outside click or focus leaving close it. From 960 to 1199 px it shows only the heart; below 960 px it hides and `MenuSupport` ends the menu drawer with both options.
- Support page: GitHub Sponsors and Buy Coffee cards.
- Floating button: `public/support/` is a byte-identical copy of the shared master (dawidolko profile repo, `shared/support`), excluded from Prettier and ESLint like `public/a11y/`, loaded next to the accessibility panel in the bottom-left corner. The footer keeps 8rem of bottom padding from 640 to 1240 px so neither floating button covers its links.
- Phones: `public/float-tuck.js`, one file shared by the sibling apps. Below 640 px it moves both floating buttons and the free side of the update notice to the right corner, tucks the buttons under the edge while the page is scrolled down and brings them back on the way up, at both ends of the page and on keyboard focus. There the last row of the footer keeps clear of the right edge, so the bottom padding is small. The e2e rel check skips its links, which use `rel="noopener"` as the master does.
