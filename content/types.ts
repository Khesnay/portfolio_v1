// The content model. Pages read these shapes through content/index.ts only,
// so a CMS can replace the data source later without touching any page.
import type { IllustrationKey } from "./illustrations";

export type { IllustrationKey };

export type Accent = "acid" | "blue" | "lilac";

/** Page accents: the case accents, plus Peach for Contact. */
export type PageAccent = Accent | "peach";

export type Rgb = [number, number, number];

/** What the background and accent do on one route. */
export type Scene = { acc: PageAccent; bg: Rgb[]; ang: number };

export type CaseSlug = "travel-rule" | "kyc-kyb" | "compliance-suite";

export type TextRun = { text: string; strong: boolean };

export type Block =
  | { type: "p"; text: string }
  | { type: "h3"; id: string; text: string }
  | { type: "ul"; items: TextRun[][] }
  | { type: "illustration"; src: IllustrationKey; name: string };

export type Section = { id: string; heading: string; blocks: Block[] };

export type CaseBody = { title: string; intro: string[]; sections: Section[] };

export type CaseSummary = {
  slug: CaseSlug;
  accent: Accent;
  /** Card colour, matches the accent. */
  colour: string;
  title: string;
  subtitle: string;
  summary: string;
  hero: IllustrationKey;
};

export type CaseStudy = CaseSummary & CaseBody & { href: string };

export type TocEntry = { id: string; label: string; level: 2 | 3 };

export type FaqItem = { question: string; answer: string };

export type PageMeta = { title: string; description: string; heading?: string };

export type NavLink = { label: string; href: string };

export type SiteContent = {
  name: string;
  tagline: string;
  baseUrl: string;
  availability: string;
  nav: { home: NavLink; cases: NavLink; contact: NavLink; cta: NavLink; mobileCta: NavLink; menu: string; close: string; casesToggle: string };
  hero: { heading: string; body: string; primary: { label: string; target: string }; secondary: { label: string; target: string }; pause: string; play: string };
  cases: { heading: string; body: string; cta: string; moreHeading: string; eyebrow: string; tocLabel: string };
  contact: {
    heading: string;
    body: string;
    modesLabel: string;
    messageMode: string;
    callMode: string;
    note: string;
    form: {
      firstName: { label: string; placeholder: string };
      lastName: { label: string; placeholder: string };
      email: { label: string; placeholder: string; hint: string };
      company: { label: string; placeholder: string };
      message: { label: string; placeholder: string };
      consent: string;
      submit: string;
      sending: string;
      sent: string;
      invalid: string;
      failed: string;
    };
    calLink: string;
  };
  faq: { heading: string; body: string; items: FaqItem[] };
  footer: { copyright: string; linkedin: NavLink; github: NavLink; privacy: NavLink };
};
