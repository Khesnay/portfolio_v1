// The only module pages import content from. Swap the data source here
// (for example Payload) and the pages stay as they are.
import rawCases from "./generated/cases.json";
import i18n from "./generated/i18n.json";
import { illustrations, type IllustrationKey } from "./illustrations";
import { jobTitle, pageMeta } from "./meta";
import { backgroundAngles, backgrounds, caseSummaries, site } from "./site";
import { altText, siteStrings } from "./site-strings";
import type { Block, CaseBody, CaseSlug, CaseStudy, Lang, PageKey, PageMeta, Scene, SiteContent, TocEntry } from "./types";

export type * from "./types";

export const LANGS = ["en", "fr", "es"] as const satisfies readonly Lang[];
export const LOCALES: Record<Lang, string> = { en: "en-GB", fr: "fr-FR", es: "es-ES" };
export const LANG_NAMES: Record<Lang, string> = { en: "English", fr: "Français", es: "Español" };
export const isLang = (v: string): v is Lang => (LANGS as readonly string[]).includes(v);

/** A site path in a language: English at the root, French under /fr, Spanish under /es. */
export const localHref = (lang: Lang, path: string): string => (lang === "en" ? path : `/${lang}${path === "/" ? "" : path}`);

// ---------- translation ----------
const dict: Record<Exclude<Lang, "en">, Record<string, string>> = i18n;
const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const missing = new Set<string>();

/** English strings asked for in French or Spanish that have no translation. A test keeps this empty. */
export const missingTranslations = (): string[] => [...missing].sort();

/** The prototype links to pages by hash; the site links to the page's address in the same language. */
const siteLinks = (html: string, lang: Lang) =>
  html.replace(/href="#([a-z-]+)" data-go="[a-z-]+"/g, (_m, route: string) => `href="${localHref(lang, `/${route}`)}" data-nav=""`);

/** The string in a language. A missing key falls back to English and is recorded. */
export function tr(lang: Lang, english: string): string {
  if (lang === "en" || SAME.has(english)) return siteLinks(english, lang);
  const key = norm(english);
  const out = dict[lang][key] ?? siteStrings[lang][key];
  if (out === undefined) { missing.add(`${lang}: ${key}`); return siteLinks(english, lang); }
  return siteLinks(out, lang);
}

/** Keys whose values are addresses, ids or names, never text to translate. */
const FIXED = new Set(["name", "baseUrl", "href", "target", "slug", "id", "url", "src", "accent", "colour", "hero", "type", "copyright"]);
/** Text that reads the same in every language. */
const SAME = new Set(["404", "LinkedIn", "GitHub"]);

/** A copy of a content object with every text in the given language, and site paths pointing at that language. */
function localize<T>(value: T, lang: Lang, key = ""): T {
  if (typeof value === "string") {
    if (key === "href") return (value.startsWith("/") ? localHref(lang, value) : value) as T;
    return (FIXED.has(key) ? value : tr(lang, value)) as T;
  }
  if (Array.isArray(value)) return value.map((v) => localize(v, lang, key)) as T;
  if (typeof value === "object" && value !== null) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localize(v, lang, k)])) as T;
  return value;
}

// ---------- case studies ----------
type RawBlock =
  | { t: "p"; x: string }
  | { t: "h3"; id: string; x: string }
  | { t: "ul"; items: [string, boolean][][] }
  | { t: "img"; src: string }
  | { t: "src"; items: [string, string, string][]; note: string };
type RawCase = { title: string; intro: string[]; meta?: [string, string][]; sections: { id: string; h: string; blocks: RawBlock[] }[] };

const escText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const toBlock = (b: RawBlock): Block => {
  switch (b.t) {
    case "p": return { type: "p", text: b.x };
    case "h3": return { type: "h3", id: b.id, text: b.x };
    // the same HTML the prototype writes for a list item, which is also its key in the translation file
    case "ul": return { type: "ul", items: b.items.map((runs) => ({ html: runs.map(([t, bold]) => (bold ? `<strong>${escText(t)}</strong>` : escText(t))).join("") })) };
    case "img": return { type: "illustration", src: b.src as IllustrationKey };
    case "src": return { type: "sources", items: b.items.map(([title, publisher, url]) => ({ title, publisher, url })), note: b.note };
  }
};

const toBody = (c: RawCase): CaseBody => ({
  title: c.title,
  intro: c.intro,
  meta: (c.meta ?? []).map(([label, value]) => ({ label, value, status: label === "Status" })),
  sections: c.sections.map((s) => ({ id: s.id, heading: s.h, blocks: s.blocks.map(toBlock) })),
});

const bodies = rawCases as unknown as Record<CaseSlug, RawCase>;
const cases: CaseStudy[] = caseSummaries.map((summary) => ({ ...summary, ...toBody(bodies[summary.slug]), href: `/case-studies/${summary.slug}` }));

const memo = <T>(make: (lang: Lang) => T) => { const made = new Map<Lang, T>(); return (lang: Lang): T => { if (!made.has(lang)) made.set(lang, make(lang)); return made.get(lang)!; }; };

export const getSite: (lang: Lang) => SiteContent = memo((lang) => localize(site, lang));

export const getCases: (lang: Lang) => CaseStudy[] = memo((lang) => localize(cases, lang));

export const getCase = (slug: string, lang: Lang): CaseStudy | undefined => getCases(lang).find((c) => c.slug === slug);

export const getOtherCases = (slug: CaseSlug, lang: Lang): CaseStudy[] => getCases(lang).filter((c) => c.slug !== slug);

// ---------- diagrams ----------
const decode = (s: string) => s.replace(/&#x([0-9a-f]+);/gi, (_m, h: string) => String.fromCodePoint(parseInt(h, 16))).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/** A diagram with its labels in the given language. Codes and sample data have no translation and stay as they are. */
export const getIllustration = (key: IllustrationKey, lang: Lang): string => {
  const svg = illustrations[key];
  if (lang === "en") return svg;
  const labels = dict[lang];
  return svg.replace(/(<tspan[^>]*>)([^<]*)(<\/tspan>)/g, (m, open: string, text: string, close: string) => {
    const out = labels[norm(decode(text))];
    return out === undefined ? m : `${open}${escText(out)}${close}`;
  });
};

export const getAltText = (key: IllustrationKey, lang: Lang): string => altText[lang][key];

// ---------- pages ----------
export const getPageMeta = (page: PageKey, lang: Lang): PageMeta => pageMeta[lang][page];

export const getJobTitle = (lang: Lang): string => jobTitle[lang];

/** Every page of the site, as a path in English. */
export const getPaths = (): { page: PageKey; path: string }[] => [
  { page: "home", path: "/" },
  ...cases.map((c) => ({ page: c.slug, path: c.href })),
  { page: "contact", path: "/contact" },
  { page: "privacy", path: "/privacy" },
];

/**
 * Accent, background colours and gradient angle per route, keyed like the prototype's routes
 * (home, the case slugs, contact). "*" is every other page: Privacy and the 404 page.
 */
export const getScenes = (): Record<string, Scene> => {
  const home = backgroundAngles.home ?? 0;
  return {
    home: { acc: "acid", bg: backgrounds.home, ang: home },
    ...Object.fromEntries(cases.map((c) => [c.slug, { acc: c.accent, bg: backgrounds[c.accent], ang: backgroundAngles[c.slug] ?? home }])),
    contact: { acc: "peach", bg: backgrounds.contact, ang: backgroundAngles.contact ?? home },
    "*": { acc: "acid", bg: backgrounds.acid, ang: home },
  };
};

export const getToc = (c: CaseStudy): TocEntry[] =>
  c.sections.flatMap((s) => [
    { id: s.id, label: s.heading, level: 2 as const },
    ...s.blocks.flatMap((b) => (b.type === "h3" ? [{ id: b.id, label: b.text, level: 3 as const }] : [])),
  ]);
