import { describe, expect, it } from "vitest";
import { getCase, getCases, getOtherCases, getSite, getToc, getScenes, isBookingOn, getIllustration, getAltText, getPageMeta } from "@/content";
import { illustrationKeys } from "@/content/illustrations";

const expected = {
  "travel-rule": "acid",
  "kyc-kyb": "blue",
  "compliance-suite": "lilac",
} as const;

describe("content module", () => {
  it("lists the three case studies in prototype order", () => {
    expect(getCases().map((c) => c.slug)).toEqual(["travel-rule", "kyc-kyb", "compliance-suite"]);
  });

  it.each(Object.entries(expected))("maps %s to the %s accent and its route", (slug, accent) => {
    const c = getCase(slug);
    expect(c).toBeDefined();
    expect(c!.accent).toBe(accent);
    expect(c!.href).toBe(`/case-studies/${slug}`);
  });

  it("returns undefined for an unknown slug", () => {
    expect(getCase("nope")).toBeUndefined();
  });

  it("gives every case a title, intro, four sections and at least one illustration", () => {
    for (const c of getCases()) {
      expect(c.title.length).toBeGreaterThan(0);
      expect(c.intro.length).toBeGreaterThan(0);
      expect(c.sections).toHaveLength(4);
      for (const s of c.sections) {
        expect(s.heading.length).toBeGreaterThan(0);
        expect(s.blocks.length).toBeGreaterThan(0);
      }
      const art = c.sections.flatMap((s) => s.blocks).filter((b) => b.type === "illustration");
      expect(art.length).toBeGreaterThan(0);
    }
  });

  it("has 15 illustrations, and every reference resolves", () => {
    expect(illustrationKeys).toHaveLength(15);
    const refs = getCases().flatMap((c) => [c.hero, ...c.sections.flatMap((s) => s.blocks).flatMap((b) => (b.type === "illustration" ? [b.src] : []))]);
    for (const r of refs) expect(getIllustration(r)).toMatch(/^<svg /);
    expect(new Set(refs).size).toBe(15);
  });

  it("uses unique section and subsection ids within each case", () => {
    for (const c of getCases()) {
      const ids = getToc(c).map((t) => t.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("builds the scroll index from sections and subsections in order", () => {
    const toc = getToc(getCase("travel-rule")!);
    expect(toc[0]).toEqual({ id: "what-the-travel-rule-is", label: "What the Travel Rule is", level: 2 });
    expect(toc.filter((t) => t.level === 2)).toHaveLength(4);
    expect(toc.some((t) => t.level === 3)).toBe(true);
  });

  it("offers the two other cases as more case studies", () => {
    expect(getOtherCases("kyc-kyb").map((c) => c.slug)).toEqual(["travel-rule", "compliance-suite"]);
  });

  it("gives each route the prototype's accent, background and angle", () => {
    const scenes = getScenes();
    expect(scenes.home).toEqual({ acc: "acid", bg: [[0.085, 0.105, 0.032], [0.075, 0.045, 0.12], [0.02, 0.12, 0.28]], ang: -2.36 });
    expect(scenes.contact).toEqual({ acc: "peach", bg: [[0.086, 0.055, 0.027], [0.051, 0.035, 0.024], [0.095, 0.002, 0.16]], ang: -1.57 });
    expect(scenes["kyc-kyb"]?.acc).toBe("blue");
    expect(scenes["compliance-suite"]).toMatchObject({ acc: "lilac", ang: 2.36 });
    expect(scenes["*"]?.acc).toBe("acid");
  });

  it("keeps call booking switched off for v1", () => {
    expect(isBookingOn()).toBe(false);
  });

  it("keeps copy free of em dashes and client names", () => {
    const all = JSON.stringify({ site: getSite(), cases: getCases() });
    expect(all).not.toContain("\u2014");
  });

  it("calls the site Max and never uses the full name", () => {
    expect(getSite().name).toBe("Max");
    expect(getSite().footer.copyright).toBe("\u00a9 2026 Max");
    const all = JSON.stringify({ site: getSite(), cases: getCases(), meta: ["home", "contact"].map((p) => getPageMeta(p as "home")) });
    expect(all).not.toMatch(/Maximilien|Avit/);
  });

  it("has alt text for every illustration", () => {
    for (const key of illustrationKeys) expect(getAltText(key).length, key).toBeGreaterThan(20);
  });

  it("has the approved title and description for every page", () => {
    expect(getPageMeta("home").title).toBe("Max | Compliance software for crypto and payment firms");
    for (const c of getCases()) expect(getPageMeta(c.slug).title).toMatch(/ \| Max$/);
    expect(getPageMeta("not-found").title).toBe("Page not found | Max");
  });

  it("uses the production domain as the base URL", () => {
    expect(getSite().baseUrl).toBe("https://khsdigital.com");
  });
});
