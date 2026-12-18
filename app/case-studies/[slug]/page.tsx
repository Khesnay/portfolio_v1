import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Art } from "@/components/Art";
import { CaseCard } from "@/components/CaseCard";
import { ScrollIndex } from "@/components/ScrollIndex";
import { Split } from "@/components/Split";
import { getCase, getCases, getOtherCases, getSite, getToc, type Block } from "@/content";
import { pageMetadata } from "@/lib/metadata";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export const generateStaticParams = () => getCases().map((c) => ({ slug: c.slug }));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const c = getCase((await params).slug);
  return c ? pageMetadata(c.slug, c.href) : {};
}

function BlockView({ b, n }: { b: Block; n: number }) {
  switch (b.type) {
    case "p":
      return <p className="rv">{b.text}</p>;
    case "h3":
      return <Split as="h3" id={b.id} text={b.text} />;
    case "ul":
      return (
        <ul className="rv">
          {b.items.map((runs, i) => (
            <li key={i}>{runs.map((r, j) => (r.strong ? <strong key={j}>{r.text}</strong> : <span key={j}>{r.text}</span>))}</li>
          ))}
        </ul>
      );
    case "illustration":
      return <Art k={b.src} instance={`article-${n}`} className={`art rv${b.src === "kyc-same" ? " small" : ""}`} />;
  }
}

export default async function CasePage({ params }: Params) {
  const c = getCase((await params).slug);
  if (!c) notFound();
  const { cases } = getSite();
  let n = 0;
  return (
    <>
      <div className="wrap">
        <div className="case">
          <aside className="rail">
            <Split as="h1" text={c.title} />
            <p className="eyebrow">{cases.eyebrow}</p>
            <Art k={c.hero} instance="rail" className="art rv" />
            <div className="intro rv">{c.intro.map((p, i) => <p key={i}>{p}</p>)}</div>
            <ScrollIndex entries={getToc(c)} label={cases.tocLabel} />
          </aside>
          <article className="article">
            {c.sections.map((s) => (
              <section key={s.id}>
                <Split as="h2" id={s.id} text={s.heading} />
                {s.blocks.map((b, i) => <BlockView key={i} b={b} n={n++} />)}
              </section>
            ))}
          </article>
        </div>
      </div>
      <section className="more wrap">
        <div className="sec-head"><Split as="h2" text={cases.moreHeading} /></div>
        <div className="cards two">
          {getOtherCases(c.slug).map((o) => <CaseCard key={o.slug} c={o} cta={cases.cta} instance={`more-${o.slug}`} />)}
        </div>
      </section>
    </>
  );
}
