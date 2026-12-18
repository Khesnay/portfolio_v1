"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

type NavLink = { label: string; href: string };
type CaseLink = { slug: string; title: string; subtitle: string; colour: string; href: string };
type Props = {
  availability: string;
  nav: { home: NavLink; cases: NavLink; contact: NavLink; cta: NavLink; mobileCta: NavLink; menu: string; close: string; casesToggle: string };
  cases: CaseLink[];
};

const Roll = ({ text }: { text: string }) => (
  <span className="roll">
    <span>{text}</span>
    <span aria-hidden="true">{text}</span>
  </span>
);

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Header({ availability, nav, cases }: Props) {
  const pathname = usePathname() ?? "/";
  const section = pathname.startsWith("/case-studies") ? "cases" : pathname.startsWith("/contact") ? "contact" : pathname === "/" ? "home" : null;
  const current = (s: string) => (section === s ? ("page" as const) : undefined);

  const navRef = useRef<HTMLElement>(null);
  const tracerRef = useRef<HTMLSpanElement>(null);
  const ddRef = useRef<HTMLDivElement>(null);
  const ddBtnRef = useRef<HTMLButtonElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const [ddOpen, setDdOpen] = useState(false);
  const [sheetHidden, setSheetHidden] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);

  // the underline tracer follows the hovered link, and rests on the current page's link
  const moveTo = useCallback((a: Element | null | undefined) => {
    const t = tracerRef.current, n = navRef.current;
    if (!t || !n) return;
    if (!a) { t.style.opacity = "0"; return; }
    const s = (a.querySelector(".roll") ?? a).getBoundingClientRect(), box = n.getBoundingClientRect();
    t.style.left = `${s.left - box.left}px`;
    t.style.width = `${s.width}px`;
    t.style.opacity = "1";
  }, []);
  const restTracer = useCallback(() => moveTo(navRef.current?.querySelector("[aria-current=page]")), [moveTo]);

  useEffect(() => {
    const id = requestAnimationFrame(restTracer);
    const onResize = () => restTracer();
    addEventListener("resize", onResize);
    document.fonts?.ready.then(restTracer).catch(() => {});
    return () => { cancelAnimationFrame(id); removeEventListener("resize", onResize); };
  }, [pathname, restTracer]);

  const openSheet = () => {
    setSheetHidden(false);
    requestAnimationFrame(() => requestAnimationFrame(() => setSheetOpen(true)));
  };
  const closeSheet = useCallback((returnFocus = true) => {
    setSheetOpen(false);
    window.setTimeout(() => setSheetHidden(true), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 550);
    if (returnFocus) menuBtnRef.current?.focus();
  }, []);

  useEffect(() => { if (sheetOpen) closeRef.current?.focus(); }, [sheetOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (!sheetHidden) { closeSheet(); return; }
      if (ddOpen) {
        setDdOpen(false);
        if (ddRef.current?.contains(document.activeElement)) ddBtnRef.current?.focus();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [ddOpen, sheetHidden, closeSheet]);

  // keep focus inside the sheet while it is open
  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !sheetRef.current) return;
    const items = [...sheetRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = items[0], last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  return (
    <>
      <header className="hdr">
        <div className="wrap">
          <Link className="avail glass" href={nav.home.href}><i aria-hidden="true"></i>{availability}</Link>
          <nav
            className="nav"
            aria-label="Main"
            ref={navRef}
            onPointerOver={(e) => { const a = (e.target as Element).closest(".nav > a, .dd-link"); if (a) moveTo(a); }}
            onPointerLeave={restTracer}
          >
            <Link href={nav.home.href} aria-current={current("home")}><Roll text={nav.home.label} /></Link>
            <div
              className={`dd${ddOpen ? " open" : ""}`}
              ref={ddRef}
              onPointerEnter={(e) => { if (e.pointerType === "mouse") setDdOpen(true); }}
              onPointerLeave={(e) => { if (e.pointerType === "mouse") setDdOpen(false); }}
              onBlur={(e) => { if (!ddRef.current?.contains(e.relatedTarget as Node)) setDdOpen(false); }}
            >
              <Link className="dd-link" href={nav.cases.href} aria-current={current("cases")}><Roll text={nav.cases.label} /></Link>
              <button
                ref={ddBtnRef}
                className="dd-btn"
                type="button"
                aria-expanded={ddOpen}
                aria-controls="dd-menu"
                aria-label={nav.casesToggle}
                onClick={() => setDdOpen((o) => !o)}
              >
                <svg viewBox="0 0 10 6" width="10" height="6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
              </button>
              <div className="dd-menu glass" id="dd-menu" inert={!ddOpen} onClick={(e) => { if ((e.target as Element).closest("a")) setDdOpen(false); }}>
                {cases.map((c, i) => (
                  <Link key={c.slug} href={c.href} style={{ "--i": i, "--k": c.colour } as React.CSSProperties}>
                    <span className="c">0{i + 1}</span>
                    <span className="t">{c.title}</span>
                    <span className="s">{c.subtitle}</span>
                  </Link>
                ))}
              </div>
            </div>
            <Link href={nav.contact.href} aria-current={current("contact")}><Roll text={nav.contact.label} /></Link>
            <span className="tracer" aria-hidden="true" ref={tracerRef}></span>
          </nav>
          <div className="actions">
            <Link className="btn primary" href={nav.cta.href}>{nav.cta.label}</Link>
            <button ref={menuBtnRef} className="btn glass menu-btn" type="button" aria-expanded={!sheetHidden} aria-controls="sheet" onClick={openSheet}>
              {nav.menu}
            </button>
          </div>
        </div>
      </header>
      <div
        className={`sheet${sheetOpen ? " open" : ""}`}
        id="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={nav.menu}
        hidden={sheetHidden}
        ref={sheetRef}
        onKeyDown={trap}
        // following any link closes the sheet, without pulling focus back to the menu button
        onClick={(e) => { if ((e.target as Element).closest("a")) closeSheet(false); }}
      >
        <div className="top">
          <Link className="avail glass" href={nav.home.href}><i aria-hidden="true"></i>{availability}</Link>
          <button ref={closeRef} className="btn glass" type="button" onClick={() => closeSheet()}>{nav.close}</button>
        </div>
        <ul>
          <li><Link href={nav.home.href} aria-current={current("home")}>{nav.home.label}</Link></li>
          <li><Link href={nav.cases.href} aria-current={current("cases")}>{nav.cases.label}</Link></li>
          {cases.map((c) => (
            <li className="sub" key={c.slug}><Link href={c.href}>{c.title}</Link></li>
          ))}
          <li><Link href={nav.contact.href} aria-current={current("contact")}>{nav.contact.label}</Link></li>
        </ul>
        <Link className="btn primary" href={nav.mobileCta.href}>{nav.mobileCta.label}</Link>
      </div>
    </>
  );
}
