# khsdigital.com

Max's portfolio site in English, French and Spanish: home, three case studies, contact with call booking, a privacy notice and a 404 page. It is served as static files from a Cloudflare Worker, which also answers three small endpoints: the contact form and the two for booking a call.

## How it is put together

- **Pages**: Next.js App Router, exported as static HTML (`output: "export"`) into `out/`.
- **Hosting**: one Cloudflare Worker with static assets. Pages are served straight from the assets store and do not run the Worker. Only `/api/*` does.
- **Languages**: English at `/`, French under `/fr/`, Spanish under `/es/`, the same paths otherwise. Every page is rendered on the server in its language; nothing is translated in the browser. `app/(en)/` and `app/[lang]/` are two thin route trees over the same views in `components/views/`. The language button loads the same page in the other language and keeps the scroll position. Nobody is redirected by browser language.
- **404**: each language has its own `404.html` (`out/404.html`, `out/fr/404.html`, `out/es/404.html`). The Worker serves the nearest one with a real 404 status. `scripts/postbuild.mjs` puts them in place.
- **Contact form**: `POST /api/message` in `worker/`. It checks Turnstile first, validates the fields, then emails the message from `contact@khsdigital.com` through a `send_email` binding, with the visitor's address in `Reply-To`.
- **Book a call**: the section on the contact page is the site's own. `GET /api/slots` returns the free times of the next five working days for the 30-minute event type (the length comes from Cal.com's answer, not from the code) and `POST /api/book` books one: Turnstile first, then the fields, then a check that the time is one of those on offer. Cal.com is the engine behind both and never reaches the visitor: no embed, no script, no request from the browser. `/book` redirects to `/contact#book`.
- **Nothing about a visitor is stored or logged**: the Worker keeps no database, and its logs hold status codes and field names only (`invocation_logs` is off in `wrangler.jsonc`).
- **No CMS**: all copy lives in `content/`.

## Where content lives

| What | File |
| --- | --- |
| Site copy, nav, FAQ, booking, privacy notice, 404, footer, background colours | `content/site.ts` |
| Case studies, translations and diagrams, taken from the prototype | `content/generated/` (written by `scripts/sync-handoff.mjs`) |
| Page titles and descriptions in three languages, from the copy reference | `content/meta.ts` |
| Strings the prototype does not have (form and booking messages, alt text), in three languages | `content/site-strings.ts` |
| Types | `content/types.ts` |
| The only way pages read content, and where it is translated | `content/index.ts` |

Pages import from `content/index.ts` and nowhere else, so a CMS can replace the module later without touching pages.

English is the key: `tr(lang, english)` looks a string up in `content/generated/i18n.json`. A string with no translation falls back to English and is recorded, and `tests/unit/i18n.test.ts` fails while any is recorded, so a gap cannot go unnoticed.

`_handoff/` is the design reference (prototype, copy reference and briefs). It is not part of the build and is never served.

## How the prototype is ported

The prototype is the specification. When the site differs from it, the site changes.

- After the prototype changes, run `node scripts/sync-handoff.mjs`. It rewrites `app/globals.css` from the prototype's `<style>` blocks, verbatim apart from the three font variables that `next/font` names and a short "site only" section at the end, and it rewrites `content/generated/` from the prototype's case studies, translations and the eleven diagrams its pages use.
- `lib/proto.ts` is the prototype's script, ported function by function: `halftone`, the background, `reveal`, `wireDots`, `wireToc`, `fitRail`, `fitSvgText`, `mountContact`, `mountFaq`, the nav (tracer, dropdown, language menu, menu sheet) and `go()`. `lib/book.ts` is its `mountBook`, with the made-up calendar replaced by the two endpoints. Lines that differ carry a comment starting `site:`.
- The React components only write the markup the prototype's templates write. `components/Route.tsx` runs `go()` on every route change.

## Run it

```bash
pnpm install
```

```bash
pnpm dev
```

`pnpm dev` runs the pages only. To run the real thing, pages plus the Worker, as it is deployed:

```bash
pnpm preview
```

## Test it

```bash
pnpm lint
```

```bash
pnpm typecheck
```

```bash
pnpm test
```

```bash
pnpm exec playwright install chromium
```

```bash
pnpm test:e2e
```

- `pnpm test` runs the unit tests (content, translations, validation, the message and booking handlers, SVG ids).
- `pnpm test:e2e` builds the site, serves it with `wrangler dev`, and runs Playwright at 1440, 1024, 768 and 390: every page in every language with axe, navigation, the language button, the scroll index, the contact panel, booking, the FAQ, reduced motion and overflow.
- `tests/e2e/parity.spec.ts` is the parity test: it opens `_handoff/prototype/index.html` next to the built site and compares computed styles, element boxes, diagram labels, full-page pixels and behaviour, for every page, the 404 page, the booking steps and the language menu, in the three languages at every width. Both pages get the same clock, and the site is given the prototype's own free times, so the two calendars are the same. The prototype loads its fonts from Google Fonts, so this test needs a network connection. Run it alone with `pnpm test:e2e parity`.
- The local Worker has no secrets, so in these tests the real endpoints answer 503 and the pages show their error states; the happy paths are tested with the endpoints stubbed.
- If Playwright cannot write to its browser cache, prefix both Playwright commands with `PLAYWRIGHT_BROWSERS_PATH=0` to keep the browser inside `node_modules`.

Screenshots of every route next to the prototype are in `docs/screenshots/`. To retake them, run `pnpm preview` in one terminal and this in another:

```bash
pnpm screenshots
```

## Configuration

Public values are in `config/public.json`:

- `turnstileSiteKey`: the Turnstile widget's site key. While it is empty the form shows its error state and sends nothing.
- `cfBeaconToken`: the Cloudflare Web Analytics token. Leave it empty if the zone uses automatic setup.

Not secret, and in `wrangler.jsonc`: the sender (`MAIL_FROM`), the destination of contact messages (`MAIL_TO`) and the Cal.com event type that calls are booked on (`CAL_EVENT_TYPE_ID`).

Secrets are never in the repo. The Worker needs two, set per environment:

```bash
pnpm exec wrangler secret put TURNSTILE_SECRET_KEY --env staging
```

```bash
pnpm exec wrangler secret put CAL_API_KEY --env staging
```

The same two with `--env production` for the live site.

Email needs Email Routing enabled on khsdigital.com, with `contact@khsdigital.com` set up there and the `MAIL_TO` address verified as a destination.

Each feature stays closed until its setup is complete, and never pretends otherwise:

- without the Turnstile secret or Email Routing, `/api/message` answers 503 and the form says the message was not sent;
- without `CAL_API_KEY` (or the Turnstile secret, for booking), `/api/slots` and `/api/book` answer 503 and the booking section says the times cannot be shown and points to the message form.

## Deploy

Staging goes to the Worker's `workers.dev` address and tells search engines not to index it:

```bash
pnpm deploy:staging
```

Production is a manual step:

```bash
pnpm deploy:production
```

The custom domain is attached once in the Cloudflare dashboard: Workers & Pages, `khsdigital`, Settings, Domains & Routes, Add, Custom domain, `khsdigital.com`.

CI (`.github/workflows/ci.yml`) runs on every pull request, as six jobs at the same time: lint, type check and unit tests; the Playwright suite in four equal parts; and the timing checks on their own. It does not deploy.

## Icons and social images

- `public/favicon.svg` is generated by `node scripts/make-favicon.mjs`.
- The Apple touch icon and one 1200x630 social image per page and language are rendered at build time (`app/apple-touch-icon.png/`, `app/og/[name]/`).
