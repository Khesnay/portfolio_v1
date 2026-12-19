// The prototype's mountBook(), ported: the three steps of "Book a call", drawn inside [data-book].
// The prototype simulates availability; here /api/slots gives the free times and /api/book creates the booking.
// Lines that differ from the prototype are marked "site:". Cal.com never appears: the browser only talks to this site.
import type { SiteContent } from "@/content";
import { BOOK_LIMITS } from "./booking";
import { TURNSTILE_SITE_KEY } from "./site-env";
import { getTurnstileToken } from "./turnstile";

type Ui = SiteContent["book"]["ui"];
type Day = { at: Date; slots: Date[] };

const LOCALES: Record<string, string> = { en: "en-GB", fr: "fr-FR", es: "es-ES" };
const esc = (s: string) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fill = (s: string, vars: Record<string, string>) => { let v = s; for (const n in vars) v = v.replace("{" + n + "}", vars[n] ?? ""); return v; };
let uid = 0;

export function mountBook(root: ParentNode, cleanups: (() => void)[]) {
  const host = root.querySelector<HTMLElement>("[data-book]"); if (!host) return;
  // site: the steps' text arrives in the page language from the server, instead of being translated here
  let ui: Ui; try { ui = JSON.parse(host.dataset.book ?? "") as Ui; } catch (err) { console.error(err); return; }
  const lang = document.documentElement.lang, locale = LOCALES[lang] ?? "en-GB";
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone, zoneName = zone.replace(/_/g, " ");
  const fDay = new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" });
  const fLong = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" });
  const fTime = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
  const dayParts = (d: Date): [string, string] => { const p = Object.fromEntries(fDay.formatToParts(d).map((x) => [x.type, x.value])); return [(p.weekday ?? "").replace(".", ""), [p.day, p.month].join(" ").replace(".", "")]; };
  let days: Day[] = [], di = 0, pick: Date | null = null;
  let alive = true, busy = false; // site: the page can change while a request is on its way
  const fit = () => { const v = host.firstElementChild; if (!v) return; const cs = getComputedStyle(host); host.style.height = Math.ceil(v.getBoundingClientRect().height + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)) + "px"; };
  const ro = new ResizeObserver(fit);
  const render = (html: string, focusSel?: string) => { host.innerHTML = `<div class="bk swap">${html}</div>`; ro.disconnect(); ro.observe(host.firstElementChild!); fit(); const f = focusSel ? host.querySelector<HTMLElement>(focusSel) : null; f?.focus({ preventScroll: true }); };
  const when = () => (pick ? `${fLong.format(pick)}, ${fTime.format(pick)}` : "");
  const timesHTML = () => { const d = days[di]; return d && d.slots.length ? d.slots.map((t, i) => `<button type="button" class="bk-time" data-time="${i}">${fTime.format(t)}</button>`).join("") : `<p class="bk-none">${esc(ui.none)}</p>`; };
  const pickView = (focusSel?: string) => render(`<p class="bk-label">${esc(ui.chooseDay)}</p>
    <div class="bk-days" role="group" aria-label="${esc(ui.days)}">${days.map((d, i) => `<button type="button" class="bk-day" data-day="${i}" aria-pressed="${i === di}" ${d.slots.length ? "" : "disabled"}><span>${dayParts(d.at)[0]}</span><b>${dayParts(d.at)[1]}</b></button>`).join("")}</div>
    <p class="bk-label">${esc(ui.chooseTime)} <span>${esc(fill(ui.inZone, { z: zoneName }))}</span></p>
    <div class="bk-times" role="group" aria-label="${esc(ui.times)}">${timesHTML()}</div>`, focusSel);
  // site: maxlength on the fields, and a place for Turnstile's invisible widget (out of the grid, so it takes no row)
  const formView = () => { const n = ++uid; render(`<button type="button" class="bk-back" data-back>${esc(ui.back)}</button>
    <p class="bk-when"><b>${esc(when())}</b><span>${esc(fill(ui.length, { z: zoneName }))}</span></p>
    <form class="form" novalidate>
      <div class="f"><label for="bn${n}">${esc(ui.name.label)}</label><input id="bn${n}" name="name" autocomplete="name" placeholder="${esc(ui.name.placeholder)}" maxlength="${BOOK_LIMITS.name}" required></div>
      <div class="f"><label for="be${n}">${esc(ui.email.label)}</label><input id="be${n}" name="email" type="email" autocomplete="email" placeholder="${esc(ui.email.placeholder)}" maxlength="${BOOK_LIMITS.email}" required></div>
      <div class="f full"><label for="bt${n}">${esc(ui.topic.label)}</label><textarea id="bt${n}" name="topic" placeholder="${esc(ui.topic.placeholder)}" maxlength="${BOOK_LIMITS.topic}"></textarea></div>
      <div class="end"><p class="consent">${ui.privacy}</p><button class="btn primary" type="submit">${esc(ui.submit)}</button></div>
      <div class="ts"></div>
      <p class="status" role="status"></p></form>`, "input"); };
  // site: no "Prototype: nothing was booked." line, because here the call is booked
  const doneView = (email: string) => render(`<div class="bk-done"><p class="bk-label">${esc(ui.booked)}</p><h3>${esc(when())}</h3><p>${esc(fill(ui.invite, { e: email }))}</p><button type="button" class="btn" data-again>${esc(ui.again)}</button></div>`, "[data-again]");
  // site: the two states the prototype cannot have, loading and no answer
  const note = (text: string) => render(`<p class="bk-none">${esc(text)}</p>`);
  const load = async (focusSel?: string) => {
    note(ui.loading);
    try {
      const res = await fetch("/api/slots", { headers: { accept: "application/json" } });
      // site: the body is let go before giving up, so the request does not stay open
      if (!res.ok) { await res.body?.cancel(); throw new Error(`slots endpoint returned ${res.status}`); }
      const data = (await res.json()) as { days?: { at: string; slots: string[] }[] };
      if (!Array.isArray(data.days) || !data.days.length) throw new Error("slots endpoint returned no days");
      if (!alive) return;
      days = data.days.map((d) => ({ at: new Date(d.at), slots: d.slots.map((s) => new Date(s)) }));
      di = Math.max(0, days.findIndex((d) => d.slots.length)); pick = null;
      pickView(focusSel);
    } catch (err) {
      console.error(err);
      // never a made-up calendar: say so, and point to the message form
      if (alive) note(ui.unavailable);
    }
  };
  const drop = (t: Date) => { for (const d of days) d.slots = d.slots.filter((s) => s.getTime() !== t.getTime()); };
  const onClick = (e: MouseEvent) => {
    const el = e.target as Element;
    const d = el.closest<HTMLElement>("[data-day]"); if (d) { if (Number(d.dataset.day) === di) return; di = Number(d.dataset.day); host.querySelectorAll(".bk-day").forEach((b) => b.setAttribute("aria-pressed", String(b === d))); const times = host.querySelector(".bk-times"); if (times) times.innerHTML = timesHTML(); fit(); return; }
    const t = el.closest<HTMLElement>("[data-time]"); if (t) { pick = days[di]?.slots[Number(t.dataset.time)] ?? null; if (pick) formView(); return; }
    // site: focus goes to the chosen day, so a keyboard user is not sent back to the top of the page
    if (el.closest("[data-back]")) { pickView(".bk-day[aria-pressed=true]"); return; }
    // site: after a booking the times are asked for again, so the one just taken is not offered twice
    if (el.closest("[data-again]")) void load(".bk-day[aria-pressed=true]");
  };
  const onSubmit = async (e: SubmitEvent) => {
    e.preventDefault(); const f = e.target as HTMLFormElement, st = f.querySelector<HTMLElement>(".status"), btn = f.querySelector<HTMLButtonElement>("button[type=submit]"), ts = f.querySelector<HTMLElement>(".ts");
    if (!st || !btn || !ts || !pick || busy) return;
    const say = (text: string, bad: boolean) => { st.textContent = text; st.style.color = bad ? "#f8c08a" : ""; };
    if (!f.checkValidity()) { say(ui.invalid, true); return; }
    const data = new FormData(f), email = String(data.get("email") ?? "").trim(), start = pick;
    // site: from here on the prototype shows the confirmation at once; the site books first, and only then says so
    busy = true; btn.disabled = true; say(ui.sending, false);
    try {
      const turnstileToken = await getTurnstileToken(ts, TURNSTILE_SITE_KEY);
      const res = await fetch("/api/book", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: String(data.get("name") ?? ""), email, topic: String(data.get("topic") ?? ""), start: start.toISOString(), timeZone: zone, language: lang in LOCALES ? lang : "en", turnstileToken }) });
      if (!alive) return;
      if (res.status === 409) { drop(start); say(ui.taken, true); return; }
      if (res.status === 422) { say(ui.invalid, true); return; }
      if (!res.ok) { await res.body?.cancel(); throw new Error(`booking endpoint returned ${res.status}`); }
      drop(start); doneView(email);
    } catch (err) {
      console.error(err);
      if (alive) say(ui.failed, true);
    } finally { busy = false; if (btn.isConnected) btn.disabled = false; }
  };
  host.addEventListener("click", onClick); host.addEventListener("submit", onSubmit);
  cleanups.push(() => { alive = false; ro.disconnect(); host.removeEventListener("click", onClick); host.removeEventListener("submit", onSubmit); });
  void load();
}
