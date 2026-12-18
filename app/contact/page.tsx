import type { Metadata } from "next";
import { ContactBlock } from "@/components/ContactBlock";
import { Faq } from "@/components/Faq";
import { getPageMeta, getSite } from "@/content";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata("contact", "/contact");

export default function Contact() {
  const site = getSite();
  return (
    <section className="wrap" style={{ paddingTop: 132 }}>
      <h1 className="sr-only">{getPageMeta("contact").title.split(" | ")[0]}</h1>
      <Faq heading={site.faq.heading} body={site.faq.body} items={site.faq.items} />
      <ContactBlock id="contact-page" copy={site.contact} />
    </section>
  );
}
