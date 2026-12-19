import { Split } from "@/components/Split";
import { getSite, type Lang } from "@/content";

/** The prototype's privacy page. The paragraphs hold their own links, as the prototype and the translation file write them. */
export function PrivacyView({ lang }: { lang: Lang }) {
  const { privacy } = getSite(lang);
  return (
    <section className="wrap legal">
      <Split as="h1" text={privacy.heading} />
      <p className="rv upd">{privacy.updated}</p>{" "}
      {privacy.sections.map((s) => (
        <div className="rv" key={s.heading}>
          <h2>{s.heading}</h2>
          {s.paragraphs.map((p, i) => <p key={i} dangerouslySetInnerHTML={{ __html: p.html }} />)}
        </div>
      ))}
    </section>
  );
}
