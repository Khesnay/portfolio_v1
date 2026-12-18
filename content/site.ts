// Site copy, verbatim from the approved prototype and the approved search copy.
// Lines marked GAP are not in either and are listed in the PR for approval.
import type { CaseSummary, IllustrationKey, PageMeta, SiteContent } from "./types";

export const site: SiteContent = {
  name: "Max",
  tagline: "Independent software engineer.",
  baseUrl: "https://khsdigital.com",
  availability: "Available now",
  nav: {
    home: { label: "Home", href: "/" },
    cases: { label: "Case studies", href: "/case-studies/travel-rule" },
    contact: { label: "Contact", href: "/contact" },
    cta: { label: "Contact me", href: "/contact" },
    mobileCta: { label: "Get in touch", href: "/contact" },
    menu: "Menu",
    close: "Close",
    casesToggle: "Show the case studies",
  },
  hero: {
    heading: "From the screen to the system behind it",
    body: "I design and build software where mistakes are expensive. Recent projects: a Travel Rule integration on two networks, identity checks tied to a firm's own records, and a monitoring view that joins three vendors into one record. I take each project from the first question to production.",
    primary: { label: "See case studies", target: "cases" },
    secondary: { label: "Get in touch", target: "contact-home" },
    pause: "Pause",
    play: "Play",
  },
  cases: {
    heading: "Case studies",
    body: "These case studies show how I take an idea and turn it into software that holds up in the real world.",
    cta: "Read the case study",
    moreHeading: "More case studies",
    eyebrow: "Case study",
    tocLabel: "On this page",
  },
  contact: {
    heading: "Get in touch.",
    body: "Tell me what you need built and by when. I reply by email within three working days, with a clear next step.",
    modesLabel: "How to get in touch",
    messageMode: "Send a message",
    callMode: "Book a call",
    note: "Calls are 30 minutes, on weekdays between 9:00 and 17:00, Barcelona time.",
    form: {
      firstName: { label: "First name", placeholder: "First name" },
      lastName: { label: "Last name", placeholder: "Last name" },
      email: { label: "Email", placeholder: "name@firm.com", hint: "Used only to reply to you." },
      company: { label: "Company (optional)", placeholder: "Company name" },
      message: { label: "What do you need built, and by when?", placeholder: "A few lines on your project and the deadline." },
      consent: "I agree to my details being used to answer this request, as set out in the privacy policy.",
      submit: "Send",
      sending: "Sending.", // GAP
      sent: "Thanks. I reply by email within three working days.", // GAP: built from the contact copy
      invalid: "Add your name, a valid email, a message, and tick the consent box.",
      failed: "Your message was not sent. Try again.", // GAP: no "or book a call" while booking is off
    },
    calLink: "max-avit-94mnqq/30min",
  },
  faq: {
    heading: "FAQ",
    body: "Short answers to what people usually ask before a first call.",
    items: [
      { question: "What happens on the 30-minute call?", answer: "We go through what you need built and your deadline. You leave with a clear next step, whether or not we work together." },
      { question: "Can I send a message instead of booking?", answer: "Yes. Use the form and describe what you need built and by when. I reply by email within three working days." },
      { question: "When can I book a call?", answer: "On weekdays, between 9:00 and 17:00, Barcelona time. Calls run on Cal Video, so you only need a browser." },
      { question: "Do you need access to our production systems?", answer: "Only what the scope needs, agreed in writing. Signing keys and fund movements stay with your team." },
      { question: "Do you give compliance or legal advice?", answer: "No. I build software. Compliance decisions stay with your compliance team and your lawyers." },
    ],
  },
  footer: {
    copyright: "© 2026 Max",
    linkedin: { label: "LinkedIn", href: "https://www.linkedin.com/in/maximilien-k-avit" },
    github: { label: "GitHub", href: "https://github.com/Khesnay" },
    privacy: { label: "Privacy", href: "/" }, // placeholder until the Privacy page exists
  },
};

/**
 * Call booking is switched off for v1: the contact block shows the form only, and Cal.com is never loaded.
 * Set to true to bring back "Send a message" / "Book a call" (BOOKING in the prototype).
 */
export const BOOKING: boolean = false;

export const caseSummaries: CaseSummary[] = [
  { slug: "travel-rule", accent: "acid", colour: "#d9f27f", title: "Travel Rule", subtitle: "Travel Rule implementation", summary: "Sending identity data between exchanges across two networks, and refusing to send an incomplete identity.", hero: "tr-hero" },
  { slug: "kyc-kyb", accent: "blue", colour: "#b3ddff", title: "KYC and KYB", subtitle: "Compliance integration", summary: "Connecting a public onboarding form, a verification vendor and the firm's records, with one identifier end to end and erasure that survives a restore.", hero: "kyc-hero" },
  { slug: "compliance-suite", accent: "lilac", colour: "#b89cf6", title: "Compliance suite", subtitle: "Bespoke internal solution", summary: "An internal compliance tool that brings custody, risk and Travel Rule data into one view for the compliance team.", hero: "cs-hero" },
];

/** Background gradient colours per accent, from BG in the prototype script. */
type Rgb = [number, number, number];

/**
 * Background gradient colours [from, to, tint], from BG in the prototype. Home blends all three accents,
 * Contact uses the Peach mode, case studies use their accent's, anything else (the 404 page) uses acid.
 */
export const backgrounds: Record<"home" | "contact" | "acid" | "blue" | "lilac", Rgb[]> = {
  home: [[0.085, 0.105, 0.032], [0.075, 0.045, 0.12], [0.02, 0.12, 0.28]],
  contact: [[0.086, 0.055, 0.027], [0.051, 0.035, 0.024], [0.095, 0.002, 0.16]],
  acid: [[0.067, 0.078, 0.027], [0.043, 0.047, 0.024], [0.004, 0.239, 0.506]],
  blue: [[0.031, 0.059, 0.09], [0.024, 0.035, 0.051], [0.255, 0.153, 0.012]],
  lilac: [[0.063, 0.043, 0.09], [0.035, 0.027, 0.051], [0, 0.329, 0.204]],
};

/** Direction of the gradient per route, in radians. Routes not listed use home's. */
export const backgroundAngles: Record<string, number> = {
  home: -2.36,
  "travel-rule": -0.79,
  "kyc-kyb": 0.79,
  "compliance-suite": 2.36,
  contact: -1.57,
};

/** Approved titles and descriptions per route (launch brief, "Search and sharing"). */
export const pageMeta: Record<"home" | "travel-rule" | "kyc-kyb" | "compliance-suite" | "contact" | "not-found", PageMeta> = {
  home: { title: "Max | Compliance software for crypto and payment firms", description: "I design and build compliance software for regulated crypto and payment firms, from the first question to production." },
  "travel-rule": { title: "Travel Rule implementation | Max", description: "How sender and receiver identity moves with a crypto transfer between providers, why regulators require it, and how I built it for a licensed exchange." },
  "kyc-kyb": { title: "KYC and KYB integration | Max", description: "How I connected an onboarding form, an identity verification service and a regulated exchange's own records, so one client stays one client." },
  "compliance-suite": { title: "Compliance suite | Max", description: "How I joined custody, risk scoring and Travel Rule data into one monitored record for a regulated exchange, with a read-only screen over it." },
  contact: { title: "Contact | Max", description: "Send a message about software you need built for a regulated crypto or payment firm." },
  "not-found": { title: "Page not found | Max", description: "", heading: "Page not found" },
};

/** Alt text for every illustration. Written for v1, listed in the PR for Max to check. */
export const altText: Record<IllustrationKey, string> = {
  "tr-hero": "Travel Rule title card, marked R.16, the international standard that sets the rule.",
  "tr-how": "How the Travel Rule system works: custody hands each transfer to a bridge, which checks the identity register and then routes the data through the protocol node or a hosted network to the counterparty. Every path writes to an audit log.",
  "tr-three": "The three parts fail on their own: the bridge decides and routes and queues if a part fails, the register maps wallets to identities and nothing is sent without it, and the node talks to other providers. Here the node is down and the bridge is holding.",
  "tr-refuse": "A transfer whose identity is incomplete, with the address missing, is held and not sent rather than sent with a guess.",
  "tr-test": "The protocol node joins the test network first, with test certificates, until it is certified, then the main network with production certificates. Test certificates are not reusable on the main network.",
  "kyc-hero": "A company onboarding case moving through three steps: identify through the registry and directors, assess through screening and owners, then compliance sign-off.",
  "kyc-same": "One identifier, APL-7Q3K, follows the same person through the website form, the vendor's identity check, the compliance decision and the firm's record: four of four match.",
  "kyc-company": "A company check in three steps: the registry shows it legally exists, ownership shows who owns and controls it, and each owner and director gets their own identity check.",
  "kyc-three": "Three parts: the form saves the application before offering the identity step, a service is the only holder of the vendor keys and gives the browser a temporary ticket, and an identifier with no personal data links form, verification, verdict and record.",
  "kyc-listen": "When the vendor's verdict changes, a signed webhook is the fast path and a scheduled check is the safety net that repairs any drift. Both write to the record, keeping the original, and the browser cannot write to it.",
  "cs-hero": "Four feeds, custody, risk, Travel Rule and monitoring, joined into one compliance view with one record per transfer.",
  "cs-sources": "Custody movements, risk scores and Travel Rule state flow into a monitoring service that joins them into one line per client. A read-only compliance view shows open alerts and a stale risk feed, and logs any request the compliance team makes.",
  "cs-join": "The join: three bought feeds, custody movements, risk scores per address and Travel Rule counterparties, become one picture that only this firm can build, from its own wallets, clients and rules.",
  "cs-monitor": "The monitoring service in three stages: intake stores each feed raw and verified, the join links wallet to client so three facts make one line, and compliance's own rules raise one alert per event. A stale risk feed raises one outage alert, and dust transfers are set aside and counted.",
  "cs-view": "The compliance view: the analyst's role is checked on both the screen and the server, a high-risk client shows its score method and source, a custody hold request stays pending until approved, and every action goes to a sealed, append-only log.",
};
