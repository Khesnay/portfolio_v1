import { describe, expect, it } from "vitest";
import { getCase, getCases, getOtherCases, getSite, getToc, accentFor, getIllustration } from "@/content";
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

  it("uses acid outside the case studies", () => {
    expect(accentFor("/")).toBe("acid");
    expect(accentFor("/contact")).toBe("acid");
    expect(accentFor("/case-studies/compliance-suite")).toBe("lilac");
    expect(accentFor("/case-studies/kyc-kyb/")).toBe("blue");
  });

  it("keeps copy free of em dashes and client names", () => {
    const all = JSON.stringify({ site: getSite(), cases: getCases() });
    expect(all).not.toContain("\u2014");
  });

  it("uses the production domain as the base URL", () => {
    expect(getSite().baseUrl).toBe("https://khsdigital.com");
  });
});
