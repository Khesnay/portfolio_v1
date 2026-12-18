import Link from "next/link";
import type { CaseStudy } from "@/content";
import { Art } from "./Art";

export function CaseCard({ c, cta, instance }: { c: CaseStudy; cta: string; instance: string }) {
  return (
    <article className="card rv" style={{ "--k": c.colour } as React.CSSProperties}>
      <h3>{c.title}</h3>
      <p className="sub">{c.subtitle}</p>
      <Art k={c.hero} instance={instance} />
      <p className="body">{c.summary}</p>
      <Link className="btn primary" href={c.href}>
        {cta}
        <span className="sr-only">: {c.title}</span>
      </Link>
    </article>
  );
}
