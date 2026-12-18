import type { Metadata } from "next";
import { ContactBlock } from "@/components/ContactBlock";
import { Faq } from "@/components/Faq";
import { getPageMeta, getSite, isBookingOn } from "@/content";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata("contact", "/contact");

export default function Contact() {
  const site = getSite();
  return (
    <section className="wrap" style={{ paddingTop: 132 }}>
      {/* a page heading for screen readers and search; it has no box of its own, so the layout is the prototype's */}
      <div className="sr-only"><h1>{getPageMeta("contact").title.split(" | ")[0]}</h1></div>
      <Faq heading={site.faq.heading} body={site.faq.body} items={site.faq.items} />
      <ContactBlock id="contact-page" copy={site.contact} booking={isBookingOn()} />
    </section>
  );
}
