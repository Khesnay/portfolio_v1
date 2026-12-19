import { BookBlock } from "@/components/BookBlock";
import { ContactBlock } from "@/components/ContactBlock";
import { Faq } from "@/components/Faq";
import { getPageMeta, getSite, type Lang } from "@/content";

export function ContactView({ lang }: { lang: Lang }) {
  const site = getSite(lang);
  return (
    <>
      <section className="wrap" style={{ paddingTop: 132 }}>
        {/* a page heading for screen readers and search; it has no box of its own, so the layout is the prototype's */}
        <div className="sr-only"><h1>{getPageMeta("contact", lang).title.split(" | ")[0]}</h1></div>
        <Faq heading={site.faq.heading} body={site.faq.body} items={site.faq.items} />
        <ContactBlock id="contact-page" copy={site.contact} />
      </section>
      <BookBlock copy={site.book} />
    </>
  );
}
