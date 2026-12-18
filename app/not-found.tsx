import type { Metadata } from "next";
import Link from "next/link";
import { Split } from "@/components/Split";
import { getPageMeta, getSite } from "@/content";

const meta = getPageMeta("not-found");

export const metadata: Metadata = { title: { absolute: meta.title }, robots: { index: false, follow: false } };

export default function NotFound() {
  const { nav } = getSite();
  return (
    <section className="wrap nf">
      <Split as="h1" text={meta.heading ?? meta.title} />
      <div className="ctas rv">
        <Link className="btn primary" href={nav.home.href}>{nav.home.label}</Link>
        <Link className="btn" href={nav.contact.href}>{nav.contact.label}</Link>
      </div>
    </section>
  );
}
