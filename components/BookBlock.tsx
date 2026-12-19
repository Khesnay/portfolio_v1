import type { SiteContent } from "@/content";
import { Split } from "./Split";

/**
 * The prototype's bookBlock(): the "Book a call" section, as markup only. mountBook() in lib/book.ts draws the
 * three steps inside [data-book] and talks to /api/slots and /api/book. The steps' text goes to it in the page
 * language through the data attribute, so nothing is translated in the browser.
 */
export function BookBlock({ copy }: { copy: SiteContent["book"] }) {
  return (
    <section className="wrap book-sec" id="book">
      <div className="book-card">
        <canvas className="ht" aria-hidden="true"></canvas>{" "}
        <div className="contact book glass rv">
          <div className="l">
            <Split as="h2" text={copy.heading} />
            <p>{copy.body}</p>{" "}
            <dl className="book-meta">
              {copy.facts.map((f) => (
                <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>
              ))}
            </dl>
          </div>{" "}
          <div className="r" data-book={JSON.stringify(copy.ui)} aria-live="polite"></div>
        </div>
      </div>
    </section>
  );
}
