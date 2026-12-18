# Claude Code session: make staging identical to the prototype, in one run

## Goal
Staging (https://khsdigital-staging.emsight.workers.dev) must look and behave the same as the approved prototype, `_handoff/prototype/index.html`, on every route, at 1440, 1024, 768 and 390 px.

Work in one run. Don't stop to ask between steps:
1. Pull in the latest reference.
2. Add the parity test.
3. Fix, and repeat until the parity test passes.
4. Run the full test suite.
5. Push to the `feat/v1` PR.
6. Redeploy staging.
7. Write the report.

The same rules as `_handoff/claude-code-prompt-portfolio-v1.md` apply:
- no secrets;
- no AI attribution;
- copy is verbatim;
- production stays Max's manual step.

## The rule for every difference
The prototype is the specification. When the site differs, change the site to match the prototype, and never the other way round.

Port code as close to verbatim as you can:
- the prototype's `<style>` block becomes the global stylesheet. Change only the font variable names that next/font requires;
- the prototype's script functions are ported line for line into client modules: `halftone`, the background, `reveal`, the split-text, `wireDots`, `wireToc`, `mountContact`, `mountCal`, `mountFaq`, nav, dropdown, menu sheet and `go()`.

Don't redesign or "improve" anything.

## Step 1: commit the latest reference
`_handoff/prototype/index.html` and `_handoff/claude-code-prompt-portfolio-v1.md` changed after your build commit (`git diff HEAD -- _handoff` shows the changes). Commit them, then read the diff. It contains:
- **Contact accent:** Contact uses the Peach accent, `[data-acc=peach]{--acc:#fbc084}`, set in `go()` when the route is `contact`.
- **Contact background:** `BG.contact` = `[[.086,.055,.027],[.051,.035,.024],[.095,.002,.16]]`.
- **Home background:** `BG.home` = `[[.085,.105,.032],[.075,.045,.12],[.02,.12,.28]]`, a dark blend of all three accents.
- **Shader motion:** `BG_ANG` sets a gradient angle per route, eased the short way round. The noise drifts on circular paths and rotates, so it doesn't slide in one direction.
- **Contact panel height:** includes the panel's own padding, and recalculates on resize (`fit()`).
- **Contact block:** form only; call booking is switched off (`BOOKING = false`).

## Step 2: add the parity test
Copy `_handoff/parity/parity.spec.ts` into the Playwright tests, and point `SITE_URL` at your local preview of the built site. It does four things:
- opens the prototype and the site at the same viewport;
- freezes animation;
- compares computed styles and element boxes, matching elements by tag and text, with a 2 px tolerance;
- compares full-page pixels, using the prototype as the baseline, within 1%;
- checks behaviour: navigation, header blur, dropdown timing, a persistent background canvas, and no layout shift.

If an assertion in the spec is wrong about the prototype itself, fix the assertion, and list it in the report. Never loosen a tolerance to make a real difference pass.

## Step 3: known defects to fix first (found on staging, 18 Dec)
1. **Scroll position:** client navigation from Home to "Case studies" landed at the bottom of the case study (scrollY 5189). The prototype's `go()` always calls `scrollTo(0, 0)`. Every route change starts at the top, with no visible jump. The browser's back and forward buttons may restore their own position.
2. **Header backdrop:** when a page opens already scrolled, the header has no backdrop, so the nav sits on top of body text. Set the `scrolled` class from `scrollY > 8` on load, on every route change and on scroll, as the prototype does.
3. **Muted text:** the call note under the contact buttons, the form labels and the footer copyright use `--ink2` (0.68 opacity). The prototype uses `--ink3` (0.44). Match it everywhere the prototype uses `--ink3`.
4. **Contact page:** no Peach accent or Peach background yet (see step 1).
5. **Loading:** the site loads in visible steps (text, then fonts, then the reveal, then the canvases). Match the prototype's first paint:
   - Fonts are preloaded, with metric-matched fallbacks, so there's no text reflow.
   - The `.rv` hidden state is applied before first paint, so content never flashes visible and then hides.
   - The background canvas is mounted once in the root layout, starts on the page colour (never black), and is never remounted between routes.
   - Route changes use the prototype's `page-in` transition instead of a hard swap.
   - The hero shader starts drawing on the first frame.
   - Layout shift stays under 0.02.


## Step 3b: Max's corrections (18 Dec, 17:16)
The prototype in `_handoff/prototype/index.html` already has items 2, 3 and 4. Commit it with step 1.

1. **Blurred navigation:**
   - Once the page scrolls past 8 px, the header gets the prototype's frosted backdrop: `.hdr::before` with `background: rgb(10 11 8 / .55)`, `backdrop-filter: blur(14px)` (plus the `-webkit-` prefix) and a bottom border in `--line`, fading in over .35 s.
   - The Case studies dropdown and the mobile menu sheet use the same `.glass` blur as the prototype.
   - Staging currently shows no blur. Check `getComputedStyle(hdr, '::before').backdropFilter`.
2. **Case studies dropdown closes too fast:**
   - After the pointer leaves, it waits 350 ms before closing, and hovering back in cancels the close.
   - An invisible 24 px bridge (`.dd-menu::before`) covers the gap between the link and the menu, so crossing the gap doesn't close it.
3. **Form:**
   - The horizontal gap between the inputs is 24 px (`.form { gap: 12px 24px }`).
   - The label "Work email" becomes "Email". The placeholder, autocomplete and validation stay the same.
4. **Call booking is off for v1:**
   - The contact block shows the form only. There are no "Send a message" / "Book a call" buttons, no call note, and no Cal.com embed.
   - In the prototype this is `BOOKING = false`. Keep the booking code behind the same kind of switch, so it can come back later. Don't load the Cal.com script anywhere.
   - Remove the calendar views from the tests.
   - The Contact meta description becomes "Send a message about software you need built for a regulated crypto or payment firm." This is a draft; Max approves it in the PR.
5. **No opening animation:** the prototype has no intro sequence. Don't add one.

## Step 4: loop until it passes
Run the parity test, fix the largest group of differences, and run it again. Repeat until every route passes at every viewport. Then run the full suite: lint, type check, Vitest, Playwright and axe.

## Step 5: redeploy staging and report
Redeploy staging. Then add to the PR description:
- the parity results table: route × viewport, styles, pixels and behaviour, all passing;
- every defect you fixed, one line each;
- any assertion you corrected in the spec, with the reason;
- anything you could not match, with the reason. This should be empty.
- the staging URL.
