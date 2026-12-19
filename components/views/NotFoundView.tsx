import Link from "next/link";
import { Split } from "@/components/Split";
import { getSite, type Lang } from "@/content";

/** The prototype's not-found page. halftone() in lib/proto.ts draws on the canvas; there is no pause button here. */
export function NotFoundView({ lang }: { lang: Lang }) {
  const { notFound, nav } = getSite(lang);
  return (
    <section className="hero wrap">
      <div className="hero-card nf">
        <canvas className="ht" aria-hidden="true"></canvas>{" "}
        <div className="hero-panel glass">
          <p className="eyebrow">{notFound.eyebrow}</p>
          <Split as="h1" text={notFound.heading} />{" "}
          <p className="rv">{notFound.body}</p>{" "}
          <div className="ctas rv">
            <Link className="btn primary" href={nav.home.href}>{notFound.home}</Link>
            <Link className="btn" href={nav.contact.href}>{notFound.contact}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
