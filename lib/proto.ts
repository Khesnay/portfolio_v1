// The script of _handoff/prototype/index.html, ported function by function and kept in its order and wording.
// The prototype writes each page's HTML and then wires it; here React writes the HTML and these functions wire it.
// Where a line differs from the prototype, a comment starting "site:" says why.
import { mountBook } from "./book";
import { fitRail } from "./rail";
import { BACKGROUND_FS, HALFTONE_FS } from "./shaders";
import { makeProgram as makeProg } from "./webgl";

export type Scene = { acc: string; bg: number[][]; ang: number };
export type Scenes = Record<string, Scene>;

export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const esc = (s: string) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// site: guarded, because this module is also loaded while the pages are built
export const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const words = (s: string, tag = "span") => esc(s).split(" ").map((w, i) => `<${tag} class="w" style="--i:${i}">${w}</${tag}>`).join(" ");

// site: listeners the prototype leaves behind on each go() are collected here and removed on the next one
let pageCleanups: (() => void)[] = [];

// ---------- FAQ ----------
export function mountFaq(root: ParentNode) {
  const box = $(".faq", root); if (!box) return;
  const items = $$(".q", box);
  // every answer reserves the height of the longest one, so the block keeps one height whichever question is open
  const size = () => { const ps = $$(".a p", box); box.style.removeProperty("--qh"); const open = $(".q.open", box);
    items.forEach((q) => q.classList.add("open")); const h = Math.max(...ps.map((p) => p.offsetHeight)); items.forEach((q) => q.classList.toggle("open", q === open)); box.style.setProperty("--qh", h + "px"); };
  size(); addEventListener("resize", size); pageCleanups.push(() => removeEventListener("resize", size));
  // site: the web fonts can arrive after the first measure, so measure again once they are in
  document.fonts?.ready.then(() => { if (box.isConnected) size(); }).catch(() => {});
  box.addEventListener("click", (e) => { const b = (e.target as Element).closest<HTMLElement>(".q button"); if (!b || b.getAttribute("aria-expanded") === "true") return;
    items.forEach((q) => { const on = q.contains(b), a = $(".a", q)!; q.classList.toggle("open", on); $("button", q)!.setAttribute("aria-expanded", String(on)); a.inert = !on; }); });
}

// ---------- contact block ----------
export function mountContact(block: HTMLElement) {
  const panel = $("[data-panel]", block); if (!panel) return;
  // site: React has already written the form into the panel, and booking has its own section, so the form is the only view
  const views: Record<string, HTMLElement> = {};
  const form = $(".form", panel);
  if (form) views.form = form;
  // the panel takes the height of its tallest view; when that changes (a six-week month, a status line), the height eases instead of jumping
  const fit = () => { const cs = getComputedStyle(panel), pad = cs.boxSizing === "border-box" ? parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth) : 0; panel.style.height = Math.ceil(Math.max(...Object.values(views).map((v) => v.getBoundingClientRect().height)) + pad) + "px"; };
  panel.style.transition = "none"; fit(); requestAnimationFrame(() => requestAnimationFrame(() => { panel.style.transition = ""; }));
  const ro = new ResizeObserver(fit); Object.values(views).forEach((v) => ro.observe(v)); addEventListener("resize", fit);
  pageCleanups.push(() => { ro.disconnect(); removeEventListener("resize", fit); });
  const set = (mode: string) => {
    $$("[data-mode]", block).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
    for (const k in views) { const on = k === mode, v = views[k]!; v.classList.toggle("off", !on); v.inert = !on; v.setAttribute("aria-hidden", String(!on)); if (on) { v.classList.remove("swap"); void v.offsetWidth; v.classList.add("swap"); } }
  };
  block.addEventListener("click", (e) => { const b = (e.target as Element).closest<HTMLElement>("[data-mode]"); if (b) set(b.dataset.mode ?? "form"); });
  // site: the submit handler lives in components/ContactBlock.tsx, because the live form really sends
  set("form");
}

// ---------- languages ----------
// site: the prototype keeps the language in the page and rewrites the text; the site serves each language at its
// own address (/fr/…, /es/…), already translated, so translate() is not ported and choosing a language loads that page
const OTHER_LANGS = /^\/(fr|es)(?=\/|$)/;
const pageLang = () => document.documentElement.lang || "en";
// translated diagram labels can be longer than the English ones: shrink a label only as much as it needs to fit its box
export function fitSvgText(svg: SVGSVGElement) {
  const tsp = [...svg.querySelectorAll<SVGTSpanElement>("tspan")];
  tsp.forEach((t) => { t.style.fontSize = ""; });
  if (pageLang() === "en") return;
  const boxes = [...svg.querySelectorAll<SVGGraphicsElement>("path,rect")].filter((p) => { const f = p.getAttribute("fill"); return f && f !== "none"; }).map((p) => { try { return p.getBBox(); } catch { return null; } }).filter((b): b is DOMRect => !!b && b.width > 20 && b.height > 10);
  const pos = tsp.map((t) => ({ t, x: parseFloat(t.getAttribute("x") ?? ""), y: parseFloat(t.getAttribute("y") ?? "") }));
  pos.forEach((p) => {
    if (isNaN(p.x) || isNaN(p.y)) return;
    const anchor = getComputedStyle(p.t.parentNode as Element).textAnchor;
    if (anchor && anchor !== "start") return;
    const inBox = boxes.filter((b) => p.x >= b.x - 1 && p.x <= b.x + b.width && p.y - 3 >= b.y && p.y - 3 <= b.y + b.height).sort((a, b) => a.width * a.height - b.width * b.height)[0];
    if (!inBox) return;
    let avail = inBox.x + inBox.width - p.x - 6;
    pos.forEach((o) => { if (o !== p && Math.abs(o.y - p.y) < 2 && o.x > p.x + 2 && o.x < inBox.x + inBox.width) avail = Math.min(avail, o.x - p.x - 6); });
    const len = p.t.getComputedTextLength();
    if (len > avail && avail > 10) { const fs = parseFloat(getComputedStyle(p.t).fontSize); p.t.style.fontSize = Math.max(fs * .6, fs * avail / len) + "px"; }
  });
}
function wireLang() {
  const btn = $(".lang-btn"), menu = $(".lang-menu"), box = $(".lang");
  if (!btn || !menu || !box) return () => {};
  const off: (() => void)[] = [];
  const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement | Document, type: K, fn: (e: HTMLElementEventMap[K]) => void) => { el.addEventListener(type, fn as EventListener); off.push(() => el.removeEventListener(type, fn as EventListener)); };
  let t = 0;
  const isOpen = () => box.classList.contains("open");
  const open = (o: boolean, focus?: boolean) => { box.classList.toggle("open", o); btn.setAttribute("aria-expanded", String(o)); if (o && focus) (menu.querySelector<HTMLElement>("[aria-checked=true]") || (menu.firstElementChild as HTMLElement | null))?.focus(); };
  let pt = "";
  on(btn, "pointerdown", (e) => { pt = e.pointerType; });
  on(btn, "click", (e) => { const mouse = e.detail > 0 && pt === "mouse"; open(mouse ? true : !isOpen(), e.detail === 0); });
  on(box, "pointerenter", (e) => { clearTimeout(t); if (e.pointerType === "mouse") open(true); });
  on(box, "pointerleave", (e) => { if (e.pointerType === "mouse") { clearTimeout(t); t = window.setTimeout(() => open(false), 350); } });
  on(menu, "click", (e) => { const b = (e.target as Element).closest<HTMLElement>("[data-lang]"); if (!b) return; open(false); btn.focus();
    const to = b.dataset.lang; if (!to || to === pageLang()) return;
    // site: the same page in the other language is another address; the scroll position is carried over and restored below
    try { sessionStorage.setItem("lang-scroll", String(scrollY)); } catch { /* private mode: the page opens at the top */ }
    const path = location.pathname.replace(OTHER_LANGS, "").replace(/\/+$/, "");
    location.assign((to === "en" ? path || "/" : `/${to}${path}`) + location.hash); });
  on(document, "click", (e) => { if (!(e.target as Element).closest(".lang")) open(false); });
  on(document, "keydown", (e) => { if (e.key === "Escape" && isOpen()) { open(false); btn.focus(); } });
  try { const y = sessionStorage.getItem("lang-scroll"); if (y !== null) { sessionStorage.removeItem("lang-scroll"); scrollTo(0, Number(y) || 0); } } catch { /* nothing to restore */ }
  return () => { off.forEach((f) => f()); clearTimeout(t); };
}

// ---------- reveal ----------
let io: IntersectionObserver | undefined;
export function reveal(root: ParentNode) {
  $$("[data-split]", root).forEach((el) => { if (!el.dataset.done) { el.innerHTML = words(el.textContent ?? ""); el.dataset.done = "1"; } });
  io?.disconnect();
  io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io!.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  $$("[data-split],.rv", root).forEach((el) => (reduce ? el.classList.add("in") : io!.observe(el)));
}

// ---------- travelling data on connectors ----------
type Dot = { c: SVGCircleElement; p: SVGPathElement; L: number; shift: number };
type DotSet = { svg: SVGSVGElement; dots: Dot[]; vis: boolean };
type WiredSvg = SVGSVGElement & { _set?: DotSet };
const strokeOnly = (el: Element) => el.getAttribute("stroke") && !el.getAttribute("fill");
let dotSets: DotSet[] = [];
const dotEls = new WeakSet<Element>(); // site: growArt() leaves these out when it measures a drawing again
let visIO: IntersectionObserver | undefined;
export function wireDots(root: ParentNode) {
  const ns = "http://www.w3.org/2000/svg";
  // site: created on first use instead of at load, so the module can be read while the pages are built
  visIO ??= new IntersectionObserver((es) => es.forEach((e) => { const t = e.target as WiredSvg; if (t._set) t._set.vis = e.isIntersecting; }), { rootMargin: "80px" });
  $$<WiredSvg>(".art svg", root).forEach((s, si) => {
    if (s._set) return; // site: already wired (React can run an effect twice in development)
    const paths = $$<SVGPathElement>("path", s).filter((p) => !/^card/.test(p.id));
    const boxes = paths.filter((p) => p.getAttribute("fill") && p.getAttribute("fill") !== "none").map((p) => p.getBBox()).filter((b) => b.width * b.height > 1500);
    const inside = (a: DOMRect, b: DOMRect) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.width <= b.x + b.width + 1 && a.y + a.height <= b.y + b.height + 1;
    const dots = paths.filter((p) => {
      if (!strokeOnly(p) || /[ZC]/.test(p.getAttribute("d") ?? "")) return false;
      if (parseFloat(p.getAttribute("stroke-opacity") || "1") < .5) return false;
      const bb = p.getBBox(); if (Math.max(bb.width, bb.height) <= 16 || p.getTotalLength() <= 24) return false;
      return !boxes.some((b) => inside(bb, b));
    }).map((p, j) => { const c = document.createElementNS(ns, "circle"); c.setAttribute("r", "2.6"); c.setAttribute("fill", p.getAttribute("stroke") ?? ""); c.style.opacity = "0"; p.parentNode!.appendChild(c); dotEls.add(c); return { c, p, L: p.getTotalLength(), shift: j * 310 + si * 170 }; });
    if (dots.length) { const set = { svg: s, dots, vis: false }; dotSets.push(set); visIO!.observe(s); s._set = set; }
  });
}
let clock = 0, lastT: number | null = null, dotsRaf = 0;
function dotsTick(now: number) {
  if (lastT !== null) clock += now - lastT; lastT = now;
  for (const s of dotSets) { if (!s.vis) continue;
    for (const d of s.dots) { const p = ((clock + d.shift) % 1800) / 1800, pt = d.p.getPointAtLength(p * d.L); d.c.setAttribute("cx", String(pt.x)); d.c.setAttribute("cy", String(pt.y)); d.c.style.opacity = Math.sin(Math.PI * p).toFixed(2); } }
  if (!reduce) dotsRaf = requestAnimationFrame(dotsTick);
}

// ---------- case page scroll index ----------
let spy: (() => void) | null = null;
// the side column: fitRail() is in lib/rail.ts, because the pages also run it before the first paint

// diagrams: enlarge the drawing inside its coloured card by up to 15%, never past the card's edge
// site: the drawing's size depends on its labels' font, so it can be measured again (when the web fonts are in):
// the wrapping group is made once and its transform is set again, where the prototype measures once
type GrownSvg = SVGSVGElement & { _wrap?: SVGGElement };
export function growArt(svg: GrownSvg) {
  const card = svg.querySelector<SVGGraphicsElement>("[id^=card]"); if (!card) return;
  let g = svg._wrap;
  if (!g) {
    const host = card.parentNode!, kids = [...host.children].filter((k) => k !== card && k.tagName !== "defs");
    if (!kids.length) return;
    g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    host.insertBefore(g, kids[0]!); kids.forEach((k) => g!.appendChild(k)); svg._wrap = g;
  }
  g.removeAttribute("transform"); delete svg.dataset.grow;
  // site: on a second measure the labels may already be shrunk; the prototype measures them at their own size, and fitSvgText() follows
  svg.querySelectorAll<SVGTSpanElement>("tspan").forEach((t) => { t.style.fontSize = ""; });
  // site: on a second measure the travelling dots are already in the group; one that has not moved yet sits at 0,0 and is left out
  const dots = [...g.querySelectorAll<SVGCircleElement>("circle")].filter((d) => dotEls.has(d));
  dots.forEach((d) => { d.style.display = "none"; });
  const c = card.getBBox(), b = g.getBBox(), pad = 12;
  dots.forEach((d) => { d.style.display = ""; });
  if (!b.width || !b.height) return;
  const k = Math.min(1.15, (c.width - pad * 2) / b.width, (c.height - pad * 2) / b.height);
  if (k <= 1.005) return;
  const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
  const w = b.width * k, h = b.height * k;
  const tx = Math.max(c.x + pad - (cx - w / 2), Math.min(0, c.x + c.width - pad - (cx + w / 2)));
  const ty = Math.max(c.y + pad - (cy - h / 2), Math.min(0, c.y + c.height - pad - (cy + h / 2)));
  g.setAttribute("transform", `translate(${cx + tx} ${cy + ty}) scale(${k}) translate(${-cx} ${-cy})`);
  svg.dataset.grow = k.toFixed(3);
}
export function wireToc(root: ParentNode) {
  fitRail();
  const toc = $(".toc", root); if (!toc) return;
  const links = $$("a", toc), targets = links.map((a) => document.getElementById(a.dataset.target ?? ""));
  const mark = () => { let cur = 0; targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < innerHeight * .35) cur = i; }); links.forEach((a, i) => a.classList.toggle("on", i === cur)); };
  spy = mark; mark();
  toc.addEventListener("click", (e) => { const a = (e.target as Element).closest<HTMLElement>("a"); if (!a) return; e.preventDefault(); document.getElementById(a.dataset.target ?? "")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); });
}

// ---------- halftone hero (shader carried over from the halftone shimmer study) ----------
let htStops: ((() => void) | null)[] = [];
export function halftone(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: false, antialias: false, alpha: true }); if (!gl) return null;
  const prog = makeProg(gl, HALFTONE_FS); if (!prog) return null;
  const U = (n: string) => gl.getUniformLocation(prog, n);
  const set: Record<string, number> = { uDot: 2.8, uChroma: .45, uEdge: .25, uRound: 0, uBend: 3, uRefl: 1.5 };
  for (const k in set) gl.uniform1f(U(k), set[k]!);
  const uRes = U("uRes"), uTime = U("uTime"), uScale = U("uScale");
  let t = 15, last = performance.now(), run = true, vis = true, still = reduce;
  const btn = canvas.parentNode!.querySelector<HTMLElement>(".play");
  // site: the two labels come from the content module in the page language, through data attributes on the button
  const label = () => { if (!btn) return; btn.textContent = (still ? btn.dataset.play : btn.dataset.pause) ?? ""; btn.setAttribute("aria-pressed", String(still)); };
  const toggle = () => { still = !still; label(); };
  label(); btn?.addEventListener("click", toggle);
  const o = new IntersectionObserver((es) => { vis = es[0]?.isIntersecting ?? true; }); o.observe(canvas);
  const frame = (now: number) => {
    if (!run) return; const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (vis && (!still || !canvas.width)) { if (!still) t += dt;
      const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.uniform2f(uRes, w, h); gl.uniform1f(uTime, t); gl.uniform1f(uScale, dpr * .95);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return () => { run = false; o.disconnect(); btn?.removeEventListener("click", toggle); };
}

// ---------- page background: moving gradient with grain, in each page's accent ----------
// site: the colours and angles (BG and BG_ANG in the prototype) come from the content module as scenes
const bgState = { cur: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], target: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], ang: -2.36, angTo: -2.36 };
let bgRedraw: (() => void) | null = null;
function background(first: Scene) {
  // site: the first frame is already in the opening page's colours and angle, so a deep link never starts on Home's and eases over
  bgState.cur = first.bg.map((c) => c.slice()); bgState.target = first.bg; bgState.ang = bgState.angTo = first.ang;
  const canvas = $<HTMLCanvasElement & { _drawn?: number }>("#bg"); if (!canvas) return () => {};
  const gl = canvas.getContext("webgl", { antialias: false }); if (!gl) { canvas.style.background = "#0f1108"; return () => {}; }
  const prog = makeProg(gl, BACKGROUND_FS);
  if (!prog) return () => {};
  const U = (n: string) => gl.getUniformLocation(prog, n), uRes = U("uRes"), uT = U("uT"), uA = U("uA"), uB = U("uB"), uC = U("uC"), uAng = U("uAng");
  let t = 40, last = performance.now(), run = true;
  const frame = (now: number) => {
    if (!run) return; // site: lets React stop the loop when it remounts in development
    const dt = Math.min(.05, (now - last) / 1000); last = now; if (!reduce) t += dt;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) bgState.cur[i]![j]! += (bgState.target[i]![j]! - bgState.cur[i]![j]!) * Math.min(1, dt * 2.5);
    { let d = bgState.angTo - bgState.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); bgState.ang += d * Math.min(1, dt * 1.8); }
    const s = Math.min(devicePixelRatio || 1, 1.5) * .6, w = Math.round(innerWidth * s), h = Math.round(innerHeight * s);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.uniform2f(uRes, w, h); gl.uniform1f(uT, t);
    gl.uniform3fv(uA, bgState.cur[0]!); gl.uniform3fv(uB, bgState.cur[1]!); gl.uniform3fv(uC, bgState.cur[2]!); gl.uniform1f(uAng, bgState.ang);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!reduce || !canvas._drawn) { canvas._drawn = 1; requestAnimationFrame(frame); }
  };
  requestAnimationFrame(frame);
  bgRedraw = () => requestAnimationFrame(frame);
  // site: under reduced motion the prototype keeps one still frame; redraw it when the window changes size
  const onResize = () => { if (reduce) bgRedraw?.(); };
  addEventListener("resize", onResize);
  return () => { run = false; bgRedraw = null; canvas._drawn = 0; removeEventListener("resize", onResize); };
}

// ---------- nav: tracer, dropdown, sheet ----------
let openDD: (on: boolean) => void = () => {};
let closeSheet: () => void = () => {};
let sheetEl: HTMLElement | null = null;
let moveTo: (a: Element | null) => void = () => {};
const currentLink = () => $(".nav [aria-current=page]");
function wireNav() {
  const nav = $(".nav"), dd = $(".dd"), ddBtn = $(".dd-btn"), sheet = $("#sheet"), menuBtn = $(".menu-btn");
  if (!nav || !dd || !ddBtn || !sheet || !menuBtn) return () => {};
  const tracer = $(".tracer", nav)!, closeBtn = $("[data-close]", sheet)!;
  sheetEl = sheet;
  const off: (() => void)[] = [];
  const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement | Window, type: K, fn: (e: HTMLElementEventMap[K]) => void) => { el.addEventListener(type, fn as EventListener); off.push(() => el.removeEventListener(type, fn as EventListener)); };
  const textBox = (a: Element) => { const s = a.querySelector(".roll") || a, r = s.getBoundingClientRect(), n = nav.getBoundingClientRect(); return { left: r.left - n.left, width: r.width }; };
  moveTo = (a) => { if (!a) { tracer.style.opacity = "0"; return; } const b = textBox(a); tracer.style.left = b.left + "px"; tracer.style.width = b.width + "px"; tracer.style.opacity = "1"; };
  on(nav, "pointerover", (e) => { const a = (e.target as Element).closest(".nav > a, .dd-link"); if (a) moveTo(a); });
  // while the Case studies menu is open, the underline stays under "Case studies"
  const restLink = () => (dd.classList.contains("open") ? $(".dd-link") : currentLink());
  on(nav, "pointerover", (e) => { if ((e.target as Element).closest(".dd")) moveTo($(".dd-link")); });
  on(nav, "pointerleave", () => moveTo(restLink()));
  openDD = (o) => { const was = dd.classList.contains("open"); dd.classList.toggle("open", o); ddBtn.setAttribute("aria-expanded", String(o)); if (was !== o && !nav.matches(":hover")) moveTo(restLink()); else if (o) moveTo($(".dd-link")); };
  on(ddBtn, "click", () => openDD(!dd.classList.contains("open")));
  on(dd, "pointerenter", (e) => { if (e.pointerType === "mouse") openDD(true); });
  let ddT = 0; // close after a short grace period, so the menu doesn't vanish when the pointer crosses the gap
  on(dd, "pointerleave", (e) => { if (e.pointerType === "mouse") { clearTimeout(ddT); ddT = window.setTimeout(() => openDD(false), 350); } });
  on(dd, "pointerenter", () => clearTimeout(ddT));
  on(window, "keydown", (e) => { if (e.key === "Escape") {
    // site: focus inside the closing menu would be lost, so it goes back to the button that opened it
    if (dd.classList.contains("open") && $(".dd-menu", dd)?.contains(document.activeElement)) ddBtn.focus();
    openDD(false); if (!sheet.hidden) closeSheet(); } });
  // site: the prototype's closed sheet is only moved off screen, so its links stay reachable by keyboard; inert keeps them out of the tab order
  sheet.inert = !!sheet.hidden;
  const openSheet = () => { sheet.hidden = false; sheet.inert = false; requestAnimationFrame(() => sheet.classList.add("open")); menuBtn.setAttribute("aria-expanded", "true"); closeBtn.focus(); };
  closeSheet = () => { sheet.classList.remove("open"); sheet.inert = true; menuBtn.setAttribute("aria-expanded", "false"); setTimeout(() => { if (!sheet.classList.contains("open")) sheet.hidden = true; }, 550); menuBtn.focus(); };
  on(menuBtn, "click", openSheet); on(closeBtn, "click", closeSheet);
  // site: keeps focus inside the open sheet (launch brief; the prototype has no focus trap)
  on(sheet, "keydown", (e) => {
    if (e.key !== "Tab") return;
    const items = $$('a[href], button:not([disabled])', sheet), first = items[0], last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  on(window, "resize", () => moveTo(currentLink()));
  document.fonts?.ready.then(() => moveTo(currentLink())).catch(() => {});
  return () => { off.forEach((f) => f()); clearTimeout(ddT); };
}

// ---------- routing ----------
/** The prototype's route name for a pathname, whatever its language: home, a case slug, contact or privacy. Anything else is "*". */
export const routeOf = (pathname: string) => {
  const p = pathname.replace(OTHER_LANGS, "").replace(/\/+$/, "");
  if (p === "") return "home";
  if (p === "/contact" || p === "/privacy") return p.slice(1);
  return /^\/case-studies\/([^/]+)$/.exec(p)?.[1] ?? "*";
};
const sceneOf = (scenes: Scenes, route: string): Scene => scenes[route] ?? scenes["*"] ?? { acc: "acid", bg: bgState.target, ang: bgState.angTo };

/**
 * What the prototype's go() does once the new page is in the document.
 * top: scroll to the top (every route change; not the first load, and not back or forward).
 * wire: false when the page did not change (a link to the page you are on), so nothing is wired twice.
 */
export function go(route: string, scenes: Scenes, { top = true, wire = true } = {}) {
  const app = $("#app"); if (!app) return;
  const s = sceneOf(scenes, route);
  if (wire) {
    htStops.forEach((f) => f?.()); htStops = [];
    dotSets = []; spy = null;
    pageCleanups.forEach((f) => f()); pageCleanups = [];
  }
  app.classList.remove("page-in"); void app.offsetWidth; app.classList.add("page-in");
  document.documentElement.dataset.acc = s.acc;
  bgState.target = s.bg; bgState.angTo = s.ang;
  if (reduce) { bgState.ang = bgState.angTo; bgState.cur = bgState.target.map((x) => x.slice()); bgRedraw?.(); }
  // site: the title, the address and aria-current are set by Next from the route
  if (top) scrollTo(0, 0);
  if (wire) {
    const arts = $$<SVGSVGElement>(".art svg", app); arts.forEach(growArt);
    reveal(app); wireDots(app); wireToc(app);
    arts.forEach(fitSvgText);
    // site: the drawings and their labels are measured again once the web fonts are in, and the side column with them
    // (the column first: it sets the size its illustration is drawn at, and where text is hinted a label's length depends on that size)
    document.fonts?.ready.then(() => { fitRail(); if (arts[0]?.isConnected) { arts.forEach(growArt); arts.forEach(fitSvgText); } }).catch(() => {});
    $$(".contact:not(.book)", app).forEach(mountContact); mountBook(app, pageCleanups); mountFaq(app);
    $$<HTMLCanvasElement>("#ht, canvas.ht", app).forEach((c) => htStops.push(halftone(c)));
  }
  openDD(false); if (sheetEl && !sheetEl.hidden) closeSheet();
  requestAnimationFrame(() => moveTo(currentLink()));
  $(".hdr")?.classList.toggle("scrolled", scrollY > 8); // site: the prototype sets this on scroll only; a page can open already scrolled
}

/** Everything the prototype starts once at load: the background, the nav, and the document listeners. Returns a stop function. */
export function start(scenes: Scenes, route: string) {
  const stopBg = background(sceneOf(scenes, route));
  const stopNav = wireNav();
  const stopLang = wireLang();
  // site: after a resize the diagrams are drawn at another size, so their labels are fitted again, once per frame
  let refit = 0;
  const onResize = () => { fitRail(); cancelAnimationFrame(refit); refit = requestAnimationFrame(() => $$<SVGSVGElement>(".art svg").forEach(fitSvgText)); };
  addEventListener("resize", onResize);
  const onScroll = () => { spy?.(); $(".hdr")?.classList.toggle("scrolled", scrollY > 8); };
  addEventListener("scroll", onScroll, { passive: true });
  const onClick = (e: MouseEvent) => {
    const t = e.target as Element;
    const s = t.closest<HTMLElement>("[data-scroll]"); if (s) { e.preventDefault(); document.getElementById(s.dataset.scroll ?? "")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); return; }
  };
  document.addEventListener("click", onClick);
  if (!reduce) dotsRaf = requestAnimationFrame(dotsTick);
  return () => { stopBg(); stopNav(); stopLang(); removeEventListener("resize", onResize); cancelAnimationFrame(refit); removeEventListener("scroll", onScroll); document.removeEventListener("click", onClick); cancelAnimationFrame(dotsRaf); lastT = null; };
}
