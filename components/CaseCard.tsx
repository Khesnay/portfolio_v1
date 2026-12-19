import Link from "next/link";
import type { CaseStudy, Lang } from "@/content";
import { Art } from "./Art";

export function CaseCard({ c, cta, lang, instance }: { c: CaseStudy; cta: string; lang: Lang; instance: string }) {
  return (
    <article className="card rv" style={{ "--k": c.colour } as React.CSSProperties}>
      <h3>{c.title}</h3>
      <p className="sub">{c.subtitle}</p>
      <Art k={c.hero} lang={lang} instance={instance} />
      <p className="body">{c.summary}</p>
      {/* the visible text is the prototype's; the label adds which case study, for screen readers and search */}
      <Link className="btn primary" href={c.href} aria-label={`${cta}: ${c.title}`}>{cta}</Link>
    </article>
  );
}
