// The only module pages import content from. Swap the data source here
// (for example Payload) and the pages stay as they are.
import { caseBodies } from "./case-studies";
import { illustrations, type IllustrationKey } from "./illustrations";
import { altText, backgroundAngles, backgrounds, BOOKING, caseSummaries, pageMeta, site } from "./site";
import type { CaseSlug, CaseStudy, Scene, SiteContent, TocEntry } from "./types";

export type * from "./types";

const cases: CaseStudy[] = caseSummaries.map((summary) => ({
  ...summary,
  ...caseBodies[summary.slug],
  href: `/case-studies/${summary.slug}`,
}));

export const getSite = (): SiteContent => site;

export const getCases = (): CaseStudy[] => cases;

const isSlug = (slug: string): slug is CaseSlug => cases.some((c) => c.slug === slug);

export const getCase = (slug: string): CaseStudy | undefined => (isSlug(slug) ? cases.find((c) => c.slug === slug) : undefined);

export const getOtherCases = (slug: CaseSlug): CaseStudy[] => cases.filter((c) => c.slug !== slug);

export const getIllustration = (key: IllustrationKey): string => illustrations[key];

export const getAltText = (key: IllustrationKey): string => altText[key];

export const getPageMeta = (page: keyof typeof pageMeta) => pageMeta[page];

export const isBookingOn = (): boolean => BOOKING;

/**
 * Accent, background colours and gradient angle per route, keyed like the prototype's routes
 * (home, the case slugs, contact). "*" is every other page, such as the 404.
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
