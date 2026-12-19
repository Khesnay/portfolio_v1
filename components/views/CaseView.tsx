import { Art } from "@/components/Art";
import { CaseCard } from "@/components/CaseCard";
import { RailFit } from "@/components/RailFit";
import { ScrollIndex } from "@/components/ScrollIndex";
import { Split } from "@/components/Split";
import { getOtherCases, getSite, getToc, type Block, type CaseStudy, type Lang } from "@/content";

function BlockView({ b, n, lang, newTab }: { b: Block; n: number; lang: Lang; newTab: string }) {
  switch (b.type) {
    case "p":
      return <p className="rv">{b.text}</p>;
    case "h3":
      return <Split as="h3" id={b.id} text={b.text} />;
    case "ul":
      return <ul className="rv">{b.items.map((it, i) => <li key={i} dangerouslySetInnerHTML={{ __html: it.html }} />)}</ul>;
    case "illustration":
      return <Art k={b.src} lang={lang} instance={`article-${n}`} className={`art rv${b.src === "kyc-same" ? " small" : ""}`} />;
    case "sources":
      return (
        <>
          <ul className="src rv">
            {b.items.map((s) => (
              <li key={s.url}>
                {/* the space before the icon is the prototype's: its translate() pads the title */}
                <a href={s.url} target="_blank" rel="noopener">
                  {s.title}{" "}
                  <svg className="ext" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></svg>
                  <span className="sr">{newTab}</span>
                </a>
                <span>{s.publisher}</span>
              </li>
            ))}
          </ul>
          <p className="src-note rv">{b.note}</p>
        </>
      );
  }
}

/** The prototype's casePage(): the side column with the role block and the scroll index, then the article. */
export function CaseView({ c, lang }: { c: CaseStudy; lang: Lang }) {
  const { cases } = getSite(lang);
  let n = 0;
  return (
    <>
      <div className="wrap">
        <div className="case">
          <aside className="rail">
            <Split as="h1" text={c.title} />
            <p className="eyebrow">{cases.eyebrow}</p>
            <Art k={c.hero} lang={lang} instance="rail" className="art rv" />{" "}
            <div className="intro rv">{c.intro.map((p, i) => <p key={i}>{p}</p>)}</div>{" "}
            {c.meta.length ? (
              <dl className="meta rv">
                {c.meta.map((m) => (
                  <div key={m.label}>
                    <dt>{m.label}</dt>
                    <dd>
                      {m.status ? <svg className="tool" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></svg> : null}
                      {m.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}{" "}
            <ScrollIndex entries={getToc(c)} label={cases.tocLabel} />
          </aside>
          <RailFit />
          <article className="article">
            {c.sections.map((s) => (
              <section key={s.id}>
                <Split as="h2" id={s.id} text={s.heading} />
                {s.blocks.map((b, i) => <BlockView key={i} b={b} n={n++} lang={lang} newTab={cases.newTab} />)}
              </section>
            ))}
          </article>
        </div>
      </div>
      <section className="more wrap">
        <div className="sec-head"><Split as="h2" text={cases.moreHeading} /></div>
        <div className="cards two">
          {getOtherCases(c.slug, lang).map((o) => <CaseCard key={o.slug} c={o} cta={cases.cta} lang={lang} instance={`more-${o.slug}`} />)}
        </div>
      </section>
    </>
  );
}
