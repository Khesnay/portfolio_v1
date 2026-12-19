// Site copy in English, word for word from the prototype (_handoff/prototype/index.html).
// French and Spanish come from content/generated/i18n.json, keyed by these English strings.
// Lines marked "site" are not in the prototype; their translations are in content/site-strings.ts.
import type { CaseSummary, SiteContent } from "./types";

export const site: SiteContent = {
  name: "Max",
  tagline: "Independent software engineer.",
  baseUrl: "https://khsdigital.com",
  availability: "Available now",
  skip: "Skip to content", // site
  nav: {
    home: { label: "Home", href: "/" },
    cases: { label: "Case studies", href: "/case-studies/travel-rule" },
    contact: { label: "Contact", href: "/contact" },
    cta: { label: "Contact me", href: "/contact" },
    mobileCta: { label: "Get in touch", href: "/contact" },
    menu: "Menu",
    close: "Close",
    casesToggle: "Show the case studies",
    language: "Language",
  },
  hero: {
    heading: "From the screen to the system behind it",
    body: "I take a product from the first question to production and keep it running: design, frontend, backend and support after launch. Fixed-scope projects or contract work in your team.",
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
    newTab: "(opens in a new tab)",
  },
  contact: {
    heading: "Get in touch.",
    body: "Tell me about the project or the role, and your timeline. I reply by email within three working days, with a clear next step.",
    form: {
      firstName: { label: "First name", placeholder: "First name" },
      lastName: { label: "Last name", placeholder: "Last name" },
      email: { label: "Email", placeholder: "name@firm.com" },
      company: { label: "Company (optional)", placeholder: "Company name" },
      message: { label: "Your project or role, and timeline", placeholder: "A few lines on the project or role, and the timeline." },
      privacy: 'Your details are used only to reply. See the <a href="#privacy" data-go="privacy">privacy notice</a>.',
      submit: "Send",
      sending: "Sending.", // site
      sent: "Thanks. I reply by email within three working days.", // site
      invalid: "Add your name, a valid email and a message.",
      failed: "Your message was not sent. Try again.", // site
    },
  },
  book: {
    heading: "Book a call.",
    body: "30 minutes to talk through the project or the role. Pick a time that suits you.",
    facts: [
      { label: "Length", value: "30 minutes" },
      { label: "Where", value: "Video call, link in the invite" },
      { label: "When", value: "Weekdays, 9:00 to 17:00, Barcelona time" },
    ],
    ui: {
      chooseDay: "Choose a day",
      days: "Days",
      chooseTime: "Choose a time",
      inZone: "in your time zone, {z}",
      times: "Times",
      none: "No free times left on this day.",
      back: "Change time",
      length: "30 minutes, {z}",
      name: { label: "Name", placeholder: "Your name" },
      email: { label: "Email", placeholder: "name@firm.com" },
      topic: { label: "What would you like to cover? (optional)", placeholder: "A line on the project or the role." },
      privacy: 'Your details are used only to arrange the call. See the <a href="#privacy" data-go="privacy">privacy notice</a>.',
      submit: "Book the call",
      invalid: "Add your name and a valid email.",
      booked: "Booked",
      invite: "A calendar invite with the video link is on its way to {e}.",
      again: "Book another time",
      loading: "Loading times.", // site
      unavailable: "Times cannot be shown right now. Use the message form above.", // site
      sending: "Booking.", // site
      failed: "The call was not booked. Try again, or use the message form above.", // site
      taken: "That time has just been taken. Choose another.", // site
    },
  },
  faq: {
    heading: "FAQ",
    body: "Short answers to what people usually ask before getting in touch.",
    items: [
      { question: "What happens after I send a message?", answer: "I read it and reply by email within three working days, with my questions or a clear next step." },
      { question: "What should I put in the message?", answer: "What you need built, the rule or partner behind it, and your deadline. A few lines is enough." },
      { question: "Can we talk on a call?", answer: "Yes. Book a 30-minute call below, on a weekday between 9:00 and 17:00, Barcelona time." },
      { question: "Do you need access to our production systems?", answer: "Only what the scope needs, agreed in writing. Signing keys and fund movements stay with your team." },
      { question: "Do you give compliance or legal advice?", answer: "No. I build software. Compliance decisions stay with your compliance team and your lawyers." },
    ],
  },
  notFound: {
    eyebrow: "404",
    heading: "Page not found.",
    body: "The address may be mistyped, or the page has moved.",
    home: "Back to home",
    contact: "Contact",
  },
  privacy: {
    heading: "Privacy",
    updated: "Last updated 18 December 2026.",
    sections: [
      { heading: "Who is responsible", paragraphs: [{ html: 'This site is run by Maximilien Avit, a sole trader registered in the United Kingdom, trading as Max. For anything about your data, write to <a href="mailto:contact@khsdigital.com">contact@khsdigital.com</a>.' }] },
      { heading: "What I collect", paragraphs: [
        { html: "When you send the contact form: your first and last name, your email, your company if you give it, and your message." },
        { html: "When you book a call: your name, your email, the time you choose and, if you add one, a note on what to cover." },
        { html: "Nothing else is collected from you directly." },
      ] },
      { heading: "Why, and on what basis", paragraphs: [{ html: "To reply to your enquiry or arrange your call and, if you ask, to prepare a proposal. The legal basis is taking the steps you ask for before a possible contract (Article 6(1)(b) UK GDPR) and my legitimate interest in answering business enquiries (Article 6(1)(f))." }] },
      { heading: "Who receives it", paragraphs: [{ html: "Cloudflare hosts this site, delivers the form and runs the bot check. Cal.com manages call bookings and sends the calendar invite. Microsoft hosts my mailbox. Each acts under its data processing terms and may process data outside the UK, including in the United States." }] },
      { heading: "Bot protection, statistics and cookies", paragraphs: [
        { html: "Cloudflare Turnstile checks that the form is sent by a person. It processes technical signals such as your IP address and browser to do that, and nothing more." },
        { html: "Cloudflare Web Analytics counts page views without cookies and without storing anything on your device. There is no advertising, no profiling and no other tracking on this site." },
      ] },
      { heading: "How long I keep it", paragraphs: [{ html: "Enquiries that do not lead to work are deleted after 12 months. If we work together, records are kept as long as UK law requires for business and tax records." }] },
      { heading: "Your rights", paragraphs: [{ html: 'You can ask to see, correct or delete your data, to restrict or object to its use, or to receive a copy. Write to <a href="mailto:contact@khsdigital.com">contact@khsdigital.com</a>. I reply within one month.' }] },
      { heading: "Complaints", paragraphs: [{ html: 'You can complain to the Information Commissioner\'s Office at <a href="https://ico.org.uk" target="_blank" rel="noopener">ico.org.uk</a>. If you live in the EU, you can also contact the data protection authority where you live.' }] },
      { heading: "Changes", paragraphs: [{ html: "If this notice changes, the new version is published here with its date." }] },
    ],
  },
  footer: {
    copyright: "© 2026 Max",
    linkedin: { label: "LinkedIn", href: "https://www.linkedin.com/in/maximilien-k-avit" },
    github: { label: "GitHub", href: "https://github.com/Khesnay" },
    privacy: { label: "Privacy", href: "/privacy" },
  },
};

export const caseSummaries: CaseSummary[] = [
  { slug: "travel-rule", accent: "acid", colour: "#d9f27f", title: "Travel Rule", subtitle: "Travel Rule implementation", summary: "Sending identity data between exchanges across two networks, and refusing to send an incomplete identity.", hero: "tr-hero" },
  { slug: "kyc-kyb", accent: "blue", colour: "#b3ddff", title: "KYC and KYB", subtitle: "Identity verification integration", summary: "Connecting a public onboarding form, a verification vendor and the firm's records, with one identifier end to end and erasure that survives a restore.", hero: "kyc-hero" },
  { slug: "compliance-suite", accent: "lilac", colour: "#b89cf6", title: "Compliance suite", subtitle: "Bespoke internal solution", summary: "An internal compliance tool, in development, that brings custody, risk and Travel Rule data into one view for the compliance team.", hero: "cs-hero" },
];

type Rgb = [number, number, number];

/**
 * Background gradient colours [from, to, tint], from BG in the prototype. Home blends all three accents,
 * Contact uses the Peach mode, case studies use their accent's, anything else (Privacy, the 404 page) uses acid.
 */
export const backgrounds: Record<"home" | "contact" | "acid" | "blue" | "lilac", Rgb[]> = {
  home: [[0.085, 0.105, 0.032], [0.075, 0.045, 0.12], [0.02, 0.12, 0.28]],
  contact: [[0.086, 0.055, 0.027], [0.051, 0.035, 0.024], [0.095, 0.002, 0.16]],
  acid: [[0.067, 0.078, 0.027], [0.043, 0.047, 0.024], [0.004, 0.239, 0.506]],
  blue: [[0.031, 0.059, 0.09], [0.024, 0.035, 0.051], [0.255, 0.153, 0.012]],
  lilac: [[0.063, 0.043, 0.09], [0.035, 0.027, 0.051], [0, 0.329, 0.204]],
};

/** Direction of the gradient per route, in radians (BG_ANG in the prototype). Routes not listed use home's. */
export const backgroundAngles: Record<string, number> = {
  home: -2.36,
  "travel-rule": -0.79,
  "kyc-kyb": 0.79,
  "compliance-suite": 2.36,
  contact: -1.57,
};
