import { CaseCard } from "@/components/CaseCard";
import { ContactBlock } from "@/components/ContactBlock";
import { Split } from "@/components/Split";
import { getCases, getJobTitle, getSite, localHref, type Lang } from "@/content";

export function HomeView({ lang }: { lang: Lang }) {
  const site = getSite(lang);
  const { hero, cases, footer } = site;
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.name,
    url: `${site.baseUrl}${localHref(lang, "/") === "/" ? "" : localHref(lang, "/")}`,
    jobTitle: getJobTitle(lang),
    sameAs: [footer.linkedin.href, footer.github.href],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }} />
      <section className="hero wrap">
        <div className="hero-card">
          {/* halftone() in lib/proto.ts draws on the canvas and runs the pause button */}
          <canvas id="ht" aria-hidden="true"></canvas>{" "}
          <div className="hero-panel glass">
            <Split as="h1" text={hero.heading} />{" "}
            <p className="rv">{hero.body}</p>{" "}
            <div className="ctas rv">
              <a className="btn primary" href={`#${hero.primary.target}`} data-scroll={hero.primary.target}>{hero.primary.label}</a>
              <a className="btn" href={`#${hero.secondary.target}`} data-scroll={hero.secondary.target}>{hero.secondary.label}</a>
            </div>
          </div>{" "}
          <button className="btn glass play" type="button" aria-pressed="false" data-pause={hero.pause} data-play={hero.play}>{hero.pause}</button>
        </div>
      </section>
      <section className="section wrap" id="cases">
        <div className="sec-head">
          <Split as="h2" text={cases.heading} />
          <p className="rv">{cases.body}</p>
        </div>
        <div className="cards">
          {getCases(lang).map((c) => <CaseCard key={c.slug} c={c} cta={cases.cta} lang={lang} instance={`card-${c.slug}`} />)}
        </div>
      </section>
      <section className="section wrap">
        <ContactBlock id="contact-home" copy={site.contact} />
      </section>
    </>
  );
}
