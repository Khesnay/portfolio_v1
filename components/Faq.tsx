import { Split } from "./Split";

type Props = { heading: string; body: string; items: { question: string; answer: string }[] };

/**
 * The prototype's faqBlock(), as markup only. mountFaq() in lib/proto.ts opens one answer at a time
 * and reserves the height of the longest, so this component keeps "open", aria-expanded and inert constant.
 * (The prototype also defines a 3D question mark, qmark(), but never draws it, so neither does the site.)
 */
export function Faq({ heading, body, items }: Props) {
  return (
    <div className="faq glass rv">
      <div className="l">
        <Split as="h2" text={heading} />
        <p>{body}</p>
      </div>{" "}
      <div className="r">
        {items.map((it, i) => (
          <div key={i} className={`q${i ? "" : " open"}`}>
            <button type="button" aria-expanded={i ? "false" : "true"} aria-controls={`qa${i}`} id={`qq${i}`}>
              <span>{it.question}</span>
              <i aria-hidden="true"></i>
            </button>
            <div className="a" id={`qa${i}`} role="region" aria-labelledby={`qq${i}`} inert={i > 0}>
              <div><p>{it.answer}</p></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
