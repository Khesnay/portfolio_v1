"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavLink = { label: string; href: string };
type CaseLink = { slug: string; title: string; subtitle: string; colour: string; href: string };
type Props = {
  lang: string;
  availability: string;
  nav: { home: NavLink; cases: NavLink; contact: NavLink; cta: NavLink; mobileCta: NavLink; menu: string; close: string; casesToggle: string; language: string };
  languages: { code: string; name: string }[];
  cases: CaseLink[];
};

const Roll = ({ text }: { text: string }) => (
  <span className="roll">
    <span>{text}</span>
    <span aria-hidden="true">{text}</span>
  </span>
);

/**
 * The prototype's header and menu sheet, as markup only. The tracer, the dropdown and the sheet
 * are wired by wireNav() in lib/proto.ts, which sets "open", "hidden" and aria-expanded itself,
 * so this component must keep those attributes constant. The route only decides aria-current.
 * The language button is wired by wireLang(): choosing a language loads the same page under /fr or /es.
 * Its name starts with the code it shows ("EN, Language: English"), so that what is read out contains what is seen (WCAG 2.5.3);
 * the prototype's name stops at "Language: English".
 */
export function Header({ lang, availability, nav, languages, cases }: Props) {
  // the same page whatever the language: /fr/contact and /contact are both "contact"
  const pathname = (usePathname() ?? "/").replace(new RegExp(`^/${lang}(?=/|$)`), "") || "/";
  const section = pathname.startsWith("/case-studies") ? "cases" : pathname.startsWith("/contact") ? "contact" : pathname === "/" ? "home" : null;
  const current = (s: string) => (section === s ? ("page" as const) : undefined);

  return (
    <>
      <header className="hdr">
        <div className="wrap">
          <Link className="avail glass" href={nav.home.href}><i></i>{availability}</Link>{" "}
          <nav className="nav" aria-label="Main">
            <Link href={nav.home.href} aria-current={current("home")}><Roll text={nav.home.label} /></Link>{" "}
            <div className="dd">
              <Link className="dd-link" href={nav.cases.href} aria-current={current("cases")}><Roll text={nav.cases.label} /></Link>{" "}
              <button className="dd-btn" type="button" aria-expanded="false" aria-controls="dd-menu" aria-label={nav.casesToggle}>
                <svg viewBox="0 0 10 6" width="10" height="6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
              </button>{" "}
              <div className="dd-menu glass" id="dd-menu">
                {cases.map((c, i) => (
                  <Link key={c.slug} href={c.href} style={{ "--i": i, "--k": c.colour } as React.CSSProperties}>
                    <span className="c">0{i + 1}</span>
                    <span className="t">{c.title}</span>
                    <span className="s">{c.subtitle}</span>
                  </Link>
                ))}
              </div>
            </div>{" "}
            <Link href={nav.contact.href} aria-current={current("contact")}><Roll text={nav.contact.label} /></Link>{" "}
            <span className="tracer" aria-hidden="true"></span>
          </nav>{" "}
          <div className="actions">
            <Link className="btn primary" href={nav.cta.href}>{nav.cta.label}</Link>
            <div className="lang">
              <button className="lang-btn glass" type="button" aria-haspopup="true" aria-expanded="false" aria-label={`${lang.toUpperCase()}, ${nav.language}: ${languages.find((l) => l.code === lang)?.name ?? ""}`}>
                <span>{lang.toUpperCase()}</span>
              </button>
              <div className="lang-menu glass" role="menu">
                {languages.map((l, i) => (
                  <button key={l.code} type="button" role="menuitemradio" aria-checked={l.code === lang ? "true" : "false"} data-lang={l.code} lang={l.code} style={{ "--i": i } as React.CSSProperties}>{l.name}</button>
                ))}
              </div>
            </div>
            <button className="btn glass menu-btn" type="button" aria-expanded="false" aria-controls="sheet">{nav.menu}</button>
          </div>
        </div>
      </header>
      <div className="sheet" id="sheet" role="dialog" aria-modal="true" aria-label={nav.menu} hidden>
        <div className="top">
          <Link className="avail glass" href={nav.home.href}><i></i>{availability}</Link>
          <button className="btn glass" type="button" data-close="">{nav.close}</button>
        </div>
        <ul id="sheet-list">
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
