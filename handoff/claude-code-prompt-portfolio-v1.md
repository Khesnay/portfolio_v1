# Claude Code session: build portfolio v1 from the approved prototype

## Your role
You are the engineer building Max's portfolio site, v1, in a new, empty repository. The design is final and approved. It's the prototype in `handoff/prototype/index.html`. Match it, then go to production.

The session has four stops. At each one, wait for Max's go-ahead:
1. **Plan.**
2. **Build,** ending with a PR.
3. **Staging.**
4. **Production.** Max deploys production himself.

## Repository
- **Path:** `REPO_PATH` (Max fills this in). It's an empty repo on Max's GitHub account `Khesnay`.
- **Stack:** Next.js (App Router), React, TypeScript in strict mode, pnpm.
- **No CMS in v1.** Content lives in typed files in the repo, and Payload comes later. Build the content layer so a CMS can replace it without rewriting pages: page components read from one `content/` module.
- **Domain:** production runs on https://khsdigital.com. Use it as the base URL for canonical links, the sitemap and Open Graph tags. Staging stays on the `*.workers.dev` URL. Max attaches the custom domain to the Worker himself, after the production deploy.
- **Hosting:** Max's personal Cloudflare account, on the free Workers plan. The pages are static, plus one small server endpoint for the contact form. Before you choose how to deploy Next.js on Cloudflare, check the current Cloudflare docs: a static export with Workers static assets and one Worker route, vinext (which Cloudflare now recommends for new Next.js apps), or the OpenNext adapter. Pick the smallest setup that stays within the free plan limits, and explain your choice in the plan.
- **Budget:** £15 in total. Add nothing paid without Max's written yes. If something needs money, stop and list the options with their costs, each with a source link.

## Design source
Copy the handoff folder into the repo as `handoff/`. Treat it as read-only reference, and don't ship it.
- `prototype/index.html` is the approved site, and the source of truth for layout, motion, copy and behaviour. Open it in a browser and use it.
- `prototype/content.json` holds the case study text, structured into sections, subheadings, paragraphs, lists and illustrations.
- `prototype/svg/*.svg` holds the 15 illustrations exported from Figma.
- The Figma file is `miBtTCv0gfF0x1VI2h0koT`, page "Short site 9 Dec", if you need exact spacing. The prototype wins where they differ.

## Pages and routes
| Page | Route | Accent |
|---|---|---|
| Home | `/` | acid |
| Travel Rule | `/case-studies/travel-rule` | acid |
| KYC and KYB | `/case-studies/kyc-kyb` | blue |
| Compliance suite | `/case-studies/compliance-suite` | lilac |
| Contact | `/contact` | acid |

The prototype uses hash routes because it's a single file. Use real routes. "Case studies" in the nav goes to the first case study, as in the prototype.

## What to carry over exactly
1. **Header:**
   - "Available now" chip, nav links Home, Case studies (with a dropdown panel listing the three cases) and Contact, and a "Contact me" button.
   - Nav links roll their text on hover, and an underline tracer follows the hovered link.
   - The dropdown opens with a clip-path reveal and staggered items.
   - Below 1024 px, a full-screen menu sheet opens from the "Menu" button: focus is trapped while it's open and Escape closes it.
2. **Background:** a full-screen WebGL gradient with moving noise and grain, in each page's accent colours, easing between pages. Use the colour values from the prototype (`BG` in the script). Render at reduced resolution, and pause when the tab is hidden.
3. **Home hero:**
   - The halftone chromatic WebGL shader behind the hero card, with a pause button.
   - The dark frosted text panel.
   - Copy verbatim from the prototype. Max will change the hero copy later, so keep it in the content module.
4. **Text reveal:** headings reveal word by word (rise, blur to sharp), and paragraphs, cards and illustrations fade up, as each enters the viewport.
5. **Buttons:**
   - Primary buttons are filled, secondary buttons are outlined.
   - On hover, only the border colour changes, to the page accent. There's no pressed darkening.
   - Focus-visible shows an accent outline.
6. **Case cards:** dark tinted frosted cards with an accent border on hover, and a primary "Read the case study" button.
7. **Case study pages:**
   - On desktop, two columns: the left rail is sticky and holds the title, the illustration, the intro and the scroll index.
   - The scroll index has one bar per section and subsection. The active section gets a long accent bar and its label, and hovering shows all the labels. Clicking scrolls to that section.
   - Below 1024 px, one column, with no index.
   - The article is built from `content.json`, with one `<h1>` per page, `<h2>` for sections and `<h3>` for subsections.
   - "More case studies" at the end shows the two other cases.
8. **Illustrations:** inline SVG, with travelling dots along connector lines, using the same rule as the prototype for which paths count as connectors. Make every SVG id unique when an illustration appears more than once on a page.
9. **Contact block** (Home, below the case studies, and the Contact page):
   - Two columns. The left holds the text and two buttons, "Send a message" and "Book a call", which switch the right column.
   - "Book a call" shows **Cal.com**, using its inline embed, styled to the dark theme with the page accent. The event is `max-avit-94mnqq/30min` (30 minutes, Cal Video, Europe/Madrid). Give the panel a fixed height so it doesn't resize while the embed loads or when the visitor switches views.
   - Video calls use Cal Video or another option Max picks. Teams is not possible with his personal Microsoft account.
   - Load the embed only when "Book a call" is chosen, and keep its script out of the first page load.
10. **Footer:** as in the prototype. LinkedIn goes to https://www.linkedin.com/in/maximilien-k-avit and GitHub to https://github.com/Khesnay, both opening in a new tab. Privacy is a placeholder until the Privacy page exists.
11. **Motion:** every animation stops under `prefers-reduced-motion`, and WebGL falls back to a flat background when it isn't available.

## Contact form backend
- The endpoint is `POST /api/message` on the Worker. It accepts first name, last name, email, company (optional), message and consent.
- **Validation:** validate on the server and fail closed. Reject a missing consent, an invalid email, and over-long fields.
- **Bot protection:** Cloudflare Turnstile in invisible mode, verified on the server before anything else.
- **Notification:** email Max at maximilien_avit@hotmail.com. Check the current Cloudflare docs for sending email from a Worker on the free plan, for example Email Routing's send-email binding to a verified address. If no free route works, stop and list the options with their costs.
- **No storage in v1:** don't store submissions unless Max agrees to a store. If he does, use D1 with an append-only table.
- **The page:** show the states from the prototype (sending, sent, error). The success text says Max replies within three working days.

## Tests
Write the failing test first, do the minimum to pass, then refactor.
- **Vitest:** the content module (every case has its sections and illustrations, and slugs and accents map correctly), the form validation, and the `/api/message` handler (rejects a bad request, rejects a failed Turnstile check, sends on a valid one, never swallows an error).
- **Playwright:**
  - every route at 1440, 768 and 390;
  - nav, dropdown and mobile menu, including keyboard and Escape;
  - the scroll index marks the right section;
  - the contact toggle switches between the form and Cal.com;
  - reduced motion turns animation off;
  - no horizontal overflow;
  - axe accessibility checks pass.
- **Screenshots:** take them at three breakpoints and compare them against the prototype opened from `handoff/`, and put them in the PR.

## Rules
- One task, one branch, one PR. The first branch is `feat/v1`. CI runs lint, type check and tests. Production deploys are manual and done by Max.
- Fail closed, deny by default, never swallow errors.
- Never read, print or commit `.env`, `.dev.vars`, keys, tokens or certificates. Secrets go through `wrangler secret`, and Max enters them himself.
- No AI attribution in commits, code, comments or the PR.
- Copy is verbatim from the prototype. Don't add or rewrite copy, and list any gaps in the PR.
- Client work stays anonymised. Add no client names, domains, logos or data.
- Writing in the UI and the docs: plain, sentence case, no em dashes.
- Add a short `README.md` covering how to run, test and deploy, and where content lives.

## Stops
1. **Plan:** the deployment approach on Cloudflare, with doc links; the email route; the folder structure; the content model; the test list; and anything that costs money. Wait for Max.
2. **Build:** the PR, with screenshots and a list of open items (hero copy, Privacy page). Wait for Max.
3. **Staging:** deploy to a staging Worker on Max's account only after his yes, and give him the URL. Wait for Max.
4. **Production:** give Max the exact commands to deploy. He runs them.
