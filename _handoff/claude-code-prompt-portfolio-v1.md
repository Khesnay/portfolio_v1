# Claude Code session: build and launch portfolio v1 in one run

## How this session runs
Max wants the site live today. Work through the whole job in one run, without stopping to ask for approval between steps:

1. Plan.
2. Build.
3. Test.
4. Open the PR.
5. Deploy staging.
6. Write the launch report.

Max reviews the report, the PR and staging. He then merges and runs the production deploy himself.

Stop early only if one of these happens:
- something would cost money;
- a step would touch anything outside this repo or Max's personal Cloudflare account;
- a test fails and you can't fix it.

If a prerequisite is missing (see below), don't stop. Build everything else, make the affected feature fail closed, and list the exact fix in the report.

## Repository
- **Path:** `/Users/max/Desktop/khsdigital`, cloned from https://github.com/Khesnay/portfolio_v1 (Max's GitHub account `Khesnay`).
- **Handoff:** in `_handoff/`. It's read-only reference: never ship it, and keep it out of the build. Delete any other `handoff/` folder: it's an older copy.
- **Stack:**
  - Next.js (App Router), React, TypeScript in strict mode, pnpm.
  - No CMS in v1. All content lives in one typed `content/` module that pages read from, so Payload can replace it later.
- **Site name:**
  - It's "Max" everywhere: titles, header, footer ("© 2026 Max") and structured data.
  - Never use Max's full name.
- **Domain:**
  - Production is https://khsdigital.com. Its DNS is already on Max's personal Cloudflare account.
  - Staging is the `*.workers.dev` URL.
  - Max attaches the custom domain after his production deploy.
- **Hosting:**
  - Max's personal Cloudflare account, free Workers plan.
  - Check the current Cloudflare docs before you choose a deployment method. The options are a static export on Workers static assets with one Worker route for the form, vinext (which Cloudflare now recommends for new Next.js apps), or OpenNext. Pick the smallest setup that stays within the free plan limits, and write your reasons and doc links in the report.
- **Budget:** £15 in total, and nothing paid without Max's written yes.

## Prerequisites Max does before starting (check each one; never ask for secret values)
1. **Cloudflare login:** `wrangler login` has been run on this machine. Check with `wrangler whoami`.
2. **Turnstile:** a Turnstile widget exists for `khsdigital.com` and the staging host. The site key is public and may go in the config. The secret key is not: Max sets it with `wrangler secret put TURNSTILE_SECRET_KEY`.
3. **Email Routing:** enabled on `khsdigital.com`, with `maximilien_avit@hotmail.com` added and verified as a destination address. Sending to a verified destination address from a Worker's `send_email` binding is free on all plans. Confirm this in the current docs, and use a sender address on `khsdigital.com`.
4. **Web Analytics:** Cloudflare Web Analytics is enabled for the site. Use the snippet or token Max gives, or Cloudflare's automatic setup on the zone.

## Design source (the prototype wins over everything else)
- **`_handoff/prototype/index.html`:** the approved site, for layout, motion, copy and behaviour. Open it in a browser and match it.
- **`_handoff/prototype/content.json`:** the case study text.
- **`_handoff/prototype/svg/`:** the 15 illustrations.
- **Figma file `miBtTCv0gfF0x1VI2h0koT`, page "Short site 9 Dec":** use it for exact spacing only. Its annotations describe the motion.

## Pages and routes
| Page | Route | Accent |
|---|---|---|
| Home | `/` | acid (background blends all three accents, `BG.home`) |
| Travel Rule | `/case-studies/travel-rule` | acid |
| KYC and KYB | `/case-studies/kyc-kyb` | blue |
| Compliance suite | `/case-studies/compliance-suite` | lilac |
| Contact | `/contact` | peach (amber `#fbc084`, Figma Accent mode Peach) |
| Not found | 404 | acid |

Use real routes, not the prototype's hash routes. "Case studies" in the nav goes to the first case study.

## Carry over exactly from the prototype
1. **Header:**
   - The "Available now" chip, with no bar behind the nav.
   - Links: Home, Case studies (with a dropdown listing the three cases) and Contact, plus a "Contact me" button.
   - Hover effects: link text rolls, an underline tracer follows the hovered link, and the dropdown opens with a clip-path reveal and staggered items.
   - Below 1024 px, a full-screen menu sheet with focus trapped while open; Escape closes it.
2. **Background:** a full-screen WebGL gradient with moving noise and grain, in each page's colours (`BG` in the prototype script: Home and Contact have their own entries), easing between pages. Each page also turns the gradient to its own angle (`BG_ANG`), and the noise drifts evenly in every direction. Render at reduced resolution, and pause when the tab is hidden.
3. **Home hero:**
   - The halftone chromatic WebGL shader, with a pause button.
   - The dark frosted text panel, with the copy verbatim, kept in the content module.
4. **Reveals:** headings reveal word by word (rise, blur to sharp). Paragraphs, cards and illustrations fade up as each enters the viewport.
5. **Buttons:**
   - Primary buttons are filled, secondary buttons are outlined.
   - On hover, only the border changes, to the accent. There is no pressed state.
   - Focus-visible shows an accent outline.
6. **Case cards:** dark tinted frosted cards, an accent border on hover, and a primary "Read the case study" button.
7. **Case study pages:**
   - On desktop, a sticky left rail holds the title, the illustration, the intro and the scroll index.
   - The scroll index:
     - one bar per section and subsection;
     - the active section shows a 32 px accent bar and its label;
     - hovering shows every label;
     - clicking a bar scrolls to that section.
   - Below 1024 px, one column, with no index.
   - The article is built from `content.json`: one `<h1>`, `<h2>` for sections, `<h3>` for subsections.
   - "More case studies" at the end shows the other two cases.
8. **Illustrations:**
   - Inline SVG, with dots travelling along the connectors, using the prototype's rule for which paths count as connectors. Nothing fades in or out.
   - Make SVG ids unique when an illustration appears more than once on a page.
9. **Contact page:** the FAQ card first, then the contact block.
   - **FAQ, left column:** "FAQ" and the short text.
   - **FAQ, right column:** the five questions verbatim.
   - **FAQ behaviour:** one item open at a time, and every answer reserves the height of the longest answer, so the card never resizes.
10. **Contact block** (Home, below the case studies, and the Contact page):
    - **Layout:** two columns, stacked below 1024 px.
    - **Left column:**
      - the text;
      - "Send a message" and "Book a call", where the selected one has an accent border;
      - the note about call times.
    - **Right column:** switches between the form and the calendar.
    - **Calendar:** the Cal.com inline embed, event `max-avit-94mnqq/30min` (30 minutes, Cal Video, Europe/Madrid), themed dark with the page accent. Load it only when "Book a call" is chosen.
    - **Height:** the panel height eases over 0.45 s whenever its content changes height, and never jumps or clips.
    - **Measuring the height:** include the panel's own padding (the prototype's `fit()`), and recalculate on resize.
11. **Footer:** as in the prototype.
    - LinkedIn: https://www.linkedin.com/in/maximilien-k-avit.
    - GitHub: https://github.com/Khesnay.
    - Both open in a new tab. Privacy is a placeholder link for now.
12. **Reduced motion and fallback:** `prefers-reduced-motion` stops every animation. Without WebGL, the page falls back to a flat background.

## Contact form backend
- **Endpoint:** `POST /api/message`. Fields: first name, last name, email, company (optional), message and consent.
- **Order of checks:**
  1. Verify Turnstile (invisible mode) on the server, first.
  2. Validate on the server and fail closed: missing consent, an invalid email or an over-long field is rejected.
- **Notification:** email `maximilien_avit@hotmail.com` through the `send_email` binding.
- **Missing setup:** if the Turnstile secret or Email Routing isn't set up, return a clear 503 and show the prototype's error state. Never fake success.
- **Storage:** store nothing in v1.
- **States on the page:** sending, sent ("I reply by email within three working days") and error, as in the prototype.

## Search and sharing (approved, use as written)
| Route | Title | Description |
|---|---|---|
| `/` | Max \| Compliance software for crypto and payment firms | I design and build compliance software for regulated crypto and payment firms, from the first question to production. |
| `/case-studies/travel-rule` | Travel Rule implementation \| Max | How sender and receiver identity moves with a crypto transfer between providers, why regulators require it, and how I built it for a licensed exchange. |
| `/case-studies/kyc-kyb` | KYC and KYB integration \| Max | How I connected an onboarding form, an identity verification service and a regulated exchange's own records, so one client stays one client. |
| `/case-studies/compliance-suite` | Compliance suite \| Max | How I joined custody, risk scoring and Travel Rule data into one monitored record for a regulated exchange, with a read-only screen over it. |
| `/contact` | Contact \| Max | Send a message or book a 30-minute call about software you need built for a regulated crypto or payment firm. |
| 404 | Page not found \| Max | none, `noindex` |

- **Indexing:**
  - A canonical URL on every page, built from https://khsdigital.com.
  - `sitemap.xml` and `robots.txt`. Staging sends `noindex`.
- **Social previews:** Open Graph and Twitter cards. One 1200x630 image per page, generated at build time: the page title and "Max" on the dark background, with a thin accent rule. No gradients on the text.
- **JSON-LD on `/`:** a `Person` with name "Max", url https://khsdigital.com, jobTitle "Software engineer", and `sameAs` set to the LinkedIn and GitHub URLs.
- **Alt text:** write alt text for every case study illustration, describing what each diagram shows, and list it in the report.
- **Favicon:** an SVG plus a 180 px Apple touch icon, from a simple "M" in the site type and the acid accent.
- **404 page:** in the site style, with links to Home and Contact.
- **Analytics:** Cloudflare Web Analytics only. In the report, say whether the Cal.com embed sets cookies.

## Tests (test first, then the code)
- **Vitest:**
  - the content module;
  - form validation;
  - the `/api/message` handler: it rejects a bad request, rejects a failed Turnstile check, returns 503 when unconfigured, sends on a valid request, and never swallows an error.
- **Playwright,** with every route at 1440, 1024, 768 and 390:
  - nav, dropdown and mobile menu, including keyboard and Escape;
  - the scroll index marks the right section;
  - the contact toggle works, and the panel never clips: `scrollHeight` equals `clientHeight` in both views, across 8 months of the calendar;
  - the FAQ card height stays fixed;
  - reduced motion turns animation off;
  - no horizontal overflow;
  - axe checks pass.
- **Screenshots:** every route at 1440, 768 and 390, next to the same views of the prototype.

## Rules
- **Branch:** one branch, `feat/v1`, and one PR. CI runs lint, type check and tests.
- **Deploys:** you deploy staging. Production is Max's manual step.
- **Errors:** fail closed, deny by default, never swallow errors.
- **Secrets:** never read, print or commit `.env`, `.dev.vars`, keys, tokens or certificates. Secrets go through `wrangler secret`, entered by Max.
- **Attribution:** no AI attribution in commits, code, comments or the PR.
- **Copy:**
  - Copy comes verbatim from the prototype: don't add or rewrite any.
  - Plain sentence case, no em dashes.
  - Client work stays anonymised.
- **README:** add a short one covering how to run, test and deploy, and where content lives.

## When you finish: the launch report (in the PR description)
1. The staging URL, and the result of a live check of every route on it.
2. The deployment method, with doc links and the reason for the choice.
3. Test results, and the screenshot comparison against the prototype.
4. The alt text for every illustration.
5. Each prerequisite, marked done or missing. For anything missing, give the exact command or dashboard step.
6. Production, written as exact commands Max runs in order:
   1. merge the PR;
   2. set the secrets (`wrangler secret put ...`);
   3. deploy production;
   4. attach `khsdigital.com` to the Worker (dashboard path).
   5. A 2-minute live check: send a test message, open "Book a call", and view the source for the canonical tag and `noindex`.
7. Open items for later: the hero copy, the Privacy page, and Search Console.
