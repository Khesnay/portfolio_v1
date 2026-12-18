// Site copy, verbatim from the approved prototype unless marked GAP.
// GAP lines are not in the prototype and are listed in the PR for approval.
import type { CaseSummary, SiteContent } from "./types";

export const site: SiteContent = {
  name: "Maximilien Avit",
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
      email: { label: "Work email", placeholder: "name@firm.com", hint: "Used only to reply to you." },
      company: { label: "Company (optional)", placeholder: "Company name" },
      message: { label: "What do you need built, and by when?", placeholder: "A few lines on your project and the deadline." },
      consent: "I agree to my details being used to answer this request, as set out in the privacy policy.",
      submit: "Send",
      sending: "Sending.", // GAP
      sent: "Thanks. I reply by email within three working days.", // GAP: built from the contact copy
      invalid: "Add your name, a valid email, a message, and tick the consent box.",
      failed: "Your message was not sent. Try again, or book a call.", // GAP
    },
    calLink: "max-avit-94mnqq/30min",
    calLoading: "Loading the calendar.", // GAP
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
    copyright: "© 2026 Maximilien Avit",
    linkedin: { label: "LinkedIn", href: "https://www.linkedin.com/in/maximilien-k-avit" },
    github: { label: "GitHub", href: "https://github.com/Khesnay" },
    privacy: { label: "Privacy", href: "/" }, // placeholder until the Privacy page exists
  },
};

export const caseSummaries: CaseSummary[] = [
  { slug: "travel-rule", accent: "acid", colour: "#d9f27f", title: "Travel Rule", subtitle: "Travel Rule implementation", summary: "Sending identity data between exchanges across two networks, and refusing to send an incomplete identity.", hero: "tr-hero" },
  { slug: "kyc-kyb", accent: "blue", colour: "#b3ddff", title: "KYC and KYB", subtitle: "Compliance integration", summary: "Connecting a public onboarding form, a verification vendor and the firm's records, with one identifier end to end and erasure that survives a restore.", hero: "kyc-hero" },
  { slug: "compliance-suite", accent: "lilac", colour: "#b89cf6", title: "Compliance suite", subtitle: "Bespoke internal solution", summary: "An internal compliance tool that brings custody, risk and Travel Rule data into one view for the compliance team.", hero: "cs-hero" },
];

/** Background gradient colours per accent, from BG in the prototype script. */
export const backgrounds: Record<"acid" | "blue" | "lilac", [number, number, number][]> = {
  acid: [[0.067, 0.078, 0.027], [0.043, 0.047, 0.024], [0.004, 0.239, 0.506]],
  blue: [[0.031, 0.059, 0.09], [0.024, 0.035, 0.051], [0.255, 0.153, 0.012]],
  lilac: [[0.063, 0.043, 0.09], [0.035, 0.027, 0.051], [0, 0.329, 0.204]],
};
