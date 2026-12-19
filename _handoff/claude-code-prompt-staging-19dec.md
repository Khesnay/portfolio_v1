# Claude Code session: bring staging up to the prototype of 19 Dec, in one run

This prompt replaces `claude-code-prompt-privacy.md`. Do not run that one.

## Goal
Staging (https://khsdigital-staging.emsight.workers.dev) must match `_handoff/prototype/index.html` as it is now: new copy, case study changes, booking, a 404 page, a privacy page, and French and Spanish. Work on `feat/v1`, one PR, staging only. Production deploys stay manual, by Max.

## Reference files (commit them first, unchanged)
- `_handoff/prototype/index.html`: the reference for layout, styles, motion and behaviour.
- `_handoff/prototype/content.json`: case study content (sections, role and status block, sources).
- `_handoff/prototype/i18n.json`: French and Spanish, keyed by the English string. HTML inside a value (links, `<strong>`) is intended.
- `_handoff/prototype/svg/`: diagrams. `tr-how`, `tr-three`, `cs-sources` and `cs-view` are no longer used on any page; remove them from the build.
- `_handoff/copy/khsdigital-copy-reference.xlsx`: every string with its ID, for humans. Titles and descriptions are in its "Search and sharing" rows, in three languages.

Where the site and the prototype differ, the prototype wins. Copy is taken word for word; do not reword anything, in any language.

## Step 1: copy and case studies
1. Home: new hero paragraph, card subtitle "Identity verification integration", Compliance suite card text with "in development".
2. Contact block: new paragraph, label "Your project or role, and timeline", new placeholder, no helper text under Email, no consent checkbox. Under the inputs, left of Send: "Your details are used only to reply. See the privacy notice." with the link to `/privacy`.
3. Case studies, from `content.json`:
   - a **Role** block under the intro in the side column (`dl.meta`), and on the Compliance suite a **Status** line with the wrench icon in the page accent;
   - the rewritten Travel Rule, KYC and KYB and Compliance suite bodies, with their new headings and anchors;
   - a **Sources** section at the end: links at 15 px, grey underline, new-window icon in the accent, "(opens in a new tab)" for screen readers, text and underline fading to the accent on hover or focus as in the prototype; publisher in small caps below; then the "Official texts, read on…" note;
   - the side column shifts its sticky offset so the table of contents is never cut off (`fitRail` in the prototype).
4. FAQ: new intro and the first three questions as in the prototype.
5. Header: the chevron sits 2 px from "Case studies"; while the Case studies menu is open, the underline stays under "Case studies".

## Step 2: privacy page
Route `/privacy`, `.legal` layout, text exactly as in the prototype (it now covers bookings and names Cal.com). Footer "Privacy" links to it. Add it to the sitemap.

## Step 3: 404 page
As the prototype's `not-found` page: halftone card, "404", "Page not found.", one line, "Back to home" and "Contact". Served with a real 404 status and `noindex`.

## Step 4: booking, in the site's own UI
A "Book a call" section on Contact, 24 px below the contact form, as in the prototype: halftone background, frosted panel, three steps (day and time, details, confirmation). The panel's height eases between steps; choosing another day swaps only the list of times and must not re-render the panel.

Cal.com is the engine and never appears to the visitor. No Cal.com embed or script on the site.
- **Server routes (Worker):**
  - `GET /api/slots`: returns free 30-minute slots for the next five working days from Cal.com's API v2 slots endpoint, for Max's 30-minute event type (slug `30min`). Cache for 60 seconds at most.
  - `POST /api/book`: verifies Turnstile first, validates name, email and the chosen start time (it must be one of the slots just offered), then creates the booking through Cal.com's API v2 with the visitor's time zone and language. Fail closed.
- Check Cal.com's current API documentation for the exact endpoints, the `cal-api-version` header and the booking fields before writing the calls.
- **Event type:** id `8339790`, slug `30min`, 30 minutes, Cal Video, 120 minutes' minimum notice (checked on 19 Dec). Keep the id in configuration (`CAL_EVENT_TYPE_ID`), and take the slot length and notice from Cal.com's answer rather than hard-coding them.
- **Booking fields:** name, email, the visitor's time zone and language, and the optional note in the booking's notes field. No guests, no phone number.
- **Secret:** the Cal.com API key is a Worker secret, `CAL_API_KEY`. Max enters it himself with wrangler. Never print it, log it or commit it. The event type is identified in configuration, not in code.
- **Missing setup:** without the key, both routes return a clear 503 and the section shows an error state with a pointer to the message form. Never fake a booking.
- **Stored and logged:** nothing about the visitor.
- **States:** loading, no times left on a day, sending, booked ("A calendar invite with the video link is on its way to …"), error. Remove the prototype's "Prototype: nothing was booked." line.
- `/book` redirects to `/contact#book`.

## Step 5: contact form backend
- No consent field. The other checks stay: Turnstile first, then name, a valid email, message, length limits.
- Notification sent from `contact@khsdigital.com` through the `send_email` binding to the verified destination, visitor's address in `Reply-To`. Destination in configuration, not in code or logs.
- If Email Routing is not set up, the clear 503 and the error state. Never fake success.

## Step 6: French and Spanish
- English at `/`, French under `/fr/…`, Spanish under `/es/…`, same paths otherwise. Server-rendered in each language; no client-side text swapping on the live site.
- Strings from `i18n.json`; a missing key falls back to English and fails a test, so gaps are visible.
- `<html lang>`, `hreflang` links for en, fr, es and `x-default` on every page, one canonical per language, all three in the sitemap. Titles, descriptions and Open Graph images per language.
- Diagram labels are translated too; a label that outgrows its box shrinks to fit, as `fitSvgText` does in the prototype (no smaller than 60% of its size).
- Dates and times in the booking section use the page language (`fr-FR`, `es-ES`, `en-GB`).
- **Language button:** a 44 px round button after "Contact me" showing EN, FR or ES in the button font. Its menu opens like the Case studies menu (wipe down, items sliding in, 350 ms grace, hover and click, Escape closes). Choosing a language goes to the same page in that language and keeps the scroll position where possible. On mobile it sits beside Menu.
- No automatic redirect by browser language.

## Step 7: verify, deploy to staging, report
- Extend the parity test to the new routes and states: `/privacy`, the 404 page, the booking steps, the language menu, and `/fr/` and `/es/` for every page. Styles, boxes and behaviour against the prototype, as before.
- Run lint, type check, Vitest, Playwright and axe. Everything passes at every viewport.
- Redeploy staging.
- In the PR description: the parity table; what changed, one line each; anything you could not match and why; confirmation that nothing about visitors is stored or logged; and the list of setup still missing on Max's side.

## Rules
- No secrets, keys, `.env` or `.dev.vars` in commits, logs or the PR.
- No AI attribution in commits, code or copy.
- No client names, domains, repositories or data anywhere.
- Max does these himself, outside this session: `CAL_API_KEY`, the Turnstile secret, and contact@khsdigital.com in Cloudflare Email Routing. If one is missing, say so in the report and leave that feature on its 503 path.
