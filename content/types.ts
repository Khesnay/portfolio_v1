// The content model. Pages read these shapes through content/index.ts only,
// so a CMS can replace the data source later without touching any page.
import type { IllustrationKey } from "./illustrations";

export type { IllustrationKey };

export type Lang = "en" | "fr" | "es";

export type Accent = "acid" | "blue" | "lilac";

/** Page accents: the case accents, plus Peach for Contact. */
export type PageAccent = Accent | "peach";

export type Rgb = [number, number, number];

/** What the background and accent do on one route. */
export type Scene = { acc: PageAccent; bg: Rgb[]; ang: number };

export type CaseSlug = "travel-rule" | "kyc-kyb" | "compliance-suite";

export type PageKey = "home" | CaseSlug | "contact" | "privacy" | "not-found";

export type Source = { title: string; publisher: string; url: string };

/** html fields hold inline HTML (strong, links), exactly as the prototype and the translation file have it. */
export type Block =
  | { type: "p"; text: string }
  | { type: "h3"; id: string; text: string }
  | { type: "ul"; items: { html: string }[] }
  | { type: "illustration"; src: IllustrationKey }
  | { type: "sources"; items: Source[]; note: string };

export type Section = { id: string; heading: string; blocks: Block[] };

export type CaseBody = { title: string; intro: string[]; meta: { label: string; value: string; status: boolean }[]; sections: Section[] };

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

export type PageMeta = { title: string; description: string };

export type NavLink = { label: string; href: string };

export type Field = { label: string; placeholder: string };

export type SiteContent = {
  name: string;
  tagline: string;
  baseUrl: string;
  availability: string;
  skip: string;
  nav: { home: NavLink; cases: NavLink; contact: NavLink; cta: NavLink; mobileCta: NavLink; menu: string; close: string; casesToggle: string; language: string };
  hero: { heading: string; body: string; primary: { label: string; target: string }; secondary: { label: string; target: string }; pause: string; play: string };
  cases: { heading: string; body: string; cta: string; moreHeading: string; eyebrow: string; tocLabel: string; newTab: string };
  contact: {
    heading: string;
    body: string;
    form: {
      firstName: Field; lastName: Field; email: Field; company: Field; message: Field;
      /** html */
      privacy: string;
      submit: string; sending: string; sent: string; invalid: string; failed: string;
    };
  };
  /** Everything the booking section shows. The steps are drawn in the browser, so these go to it as one object. */
  book: {
    heading: string;
    body: string;
    facts: { label: string; value: string }[];
    ui: {
      chooseDay: string; days: string; chooseTime: string; inZone: string; times: string; none: string;
      back: string; length: string; name: Field; email: Field; topic: Field;
      /** html */
      privacy: string;
      submit: string; invalid: string; booked: string; invite: string; again: string;
      loading: string; unavailable: string; sending: string; failed: string; taken: string;
    };
  };
  faq: { heading: string; body: string; items: FaqItem[] };
  notFound: { eyebrow: string; heading: string; body: string; home: string; contact: string };
  privacy: { heading: string; updated: string; sections: { heading: string; paragraphs: { html: string }[] }[] };
  footer: { copyright: string; linkedin: NavLink; github: NavLink; privacy: NavLink };
};
