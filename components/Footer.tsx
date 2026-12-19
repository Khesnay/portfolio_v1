import Link from "next/link";
import { getSite, type Lang } from "@/content";

export function Footer({ lang }: { lang: Lang }) {
  const { tagline, footer, nav } = getSite(lang);
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="col">
          <p className="tag">{tagline}</p>
          <p className="copy">{footer.copyright}</p>
        </div>
        <nav className="col" aria-label="Footer">
          <Link href={nav.home.href}>{nav.home.label}</Link>
          <Link href={nav.cases.href}>{nav.cases.label}</Link>
          <Link href={nav.contact.href}>{nav.contact.label}</Link>
        </nav>
        <div className="col">
          <a href={footer.linkedin.href} target="_blank" rel="noopener noreferrer">{footer.linkedin.label}</a>
          <a href={footer.github.href} target="_blank" rel="noopener noreferrer">{footer.github.label}</a>
          <Link href={footer.privacy.href}>{footer.privacy.label}</Link>
        </div>
      </div>
    </footer>
  );
}
