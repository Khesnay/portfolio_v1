import { describe, expect, it } from "vitest";
import { getCase, getCases, getOtherCases, getPaths, getSite, getToc, getScenes, getIllustration, getAltText, getPageMeta, getJobTitle, LANGS, localHref } from "@/content";
import { illustrationKeys } from "@/content/illustrations";

const expected = {
  "travel-rule": "acid",
  "kyc-kyb": "blue",
  "compliance-suite": "lilac",
} as const;

describe("content module", () => {
  it("lists the three case studies in prototype order", () => {
    expect(getCases("en").map((c) => c.slug)).toEqual(["travel-rule", "kyc-kyb", "compliance-suite"]);
  });

  it.each(Object.entries(expected))("maps %s to the %s accent and its route", (slug, accent) => {
    const c = getCase(slug, "en");
    expect(c).toBeDefined();
    expect(c!.accent).toBe(accent);
    expect(c!.href).toBe(`/case-studies/${slug}`);
  });

  it("returns undefined for an unknown slug", () => {
    expect(getCase("nope", "en")).toBeUndefined();
  });

  it("gives every case a title, intro, a role, and five sections ending in its sources", () => {
    for (const c of getCases("en")) {
      expect(c.title.length).toBeGreaterThan(0);
      expect(c.intro.length).toBeGreaterThan(0);
      expect(c.meta[0]?.label).toBe("Role");
      expect(c.sections).toHaveLength(5);
      for (const s of c.sections) {
        expect(s.heading.length).toBeGreaterThan(0);
        expect(s.blocks.length).toBeGreaterThan(0);
      }
      expect(c.sections.flatMap((s) => s.blocks).filter((b) => b.type === "illustration").length).toBeGreaterThan(0);
      const last = c.sections.at(-1)!;
      expect(last.id).toBe("sources");
      const src = last.blocks.find((b) => b.type === "sources");
      expect(src?.type === "sources" && src.items.length).toBeGreaterThan(0);
      if (src?.type === "sources") for (const s of src.items) expect(s.url).toMatch(/^https:\/\//);
    }
  });

  it("marks Compliance suite, and only it, as in development", () => {
    const status = (slug: string) => getCase(slug, "en")!.meta.filter((m) => m.status);
    expect(status("compliance-suite")).toEqual([{ label: "Status", value: "In development.", status: true }]);
    expect(status("travel-rule")).toEqual([]);
    expect(status("kyc-kyb")).toEqual([]);
  });

  it("builds only the 11 diagrams a page uses", () => {
    const refs = getCases("en").flatMap((c) => [c.hero, ...c.sections.flatMap((s) => s.blocks).flatMap((b) => (b.type === "illustration" ? [b.src] : []))]);
    for (const r of refs) expect(getIllustration(r, "en")).toMatch(/^<svg /);
    expect([...new Set(refs)].sort()).toEqual([...illustrationKeys].sort());
    expect(illustrationKeys).toHaveLength(11);
    for (const gone of ["tr-how", "tr-three", "cs-sources", "cs-view"]) expect(illustrationKeys).not.toContain(gone);
  });

  it("uses unique section and subsection ids within each case", () => {
    for (const c of getCases("en")) {
      const ids = getToc(c).map((t) => t.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("builds the scroll index from sections and subsections in order", () => {
    const toc = getToc(getCase("travel-rule", "en")!);
    expect(toc[0]).toEqual({ id: "travel-rule-101", label: getCase("travel-rule", "en")!.sections[0]!.heading, level: 2 });
    expect(toc.filter((t) => t.level === 2).map((t) => t.id)).toEqual(["travel-rule-101", "why-it-exists", "how-i-built-it", "what-to-take-from-it", "sources"]);
  });

  it("offers the two other cases as more case studies", () => {
    expect(getOtherCases("kyc-kyb", "en").map((c) => c.slug)).toEqual(["travel-rule", "compliance-suite"]);
  });

  it("gives each route the prototype's accent, background and angle", () => {
    const scenes = getScenes();
    expect(scenes.home).toEqual({ acc: "acid", bg: [[0.085, 0.105, 0.032], [0.075, 0.045, 0.12], [0.02, 0.12, 0.28]], ang: -2.36 });
    expect(scenes.contact).toEqual({ acc: "peach", bg: [[0.086, 0.055, 0.027], [0.051, 0.035, 0.024], [0.095, 0.002, 0.16]], ang: -1.57 });
    expect(scenes["kyc-kyb"]?.acc).toBe("blue");
    expect(scenes["compliance-suite"]).toMatchObject({ acc: "lilac", ang: 2.36 });
    // Privacy and the 404 page
    expect(scenes["*"]).toMatchObject({ acc: "acid", ang: -2.36 });
  });

  it("has the copy of 19 December, word for word", () => {
    const s = getSite("en");
    expect(s.hero.body).toBe("I take a product from the first question to production and keep it running: design, frontend, backend and support after launch. Fixed-scope projects or contract work in your team.");
    expect(getCase("kyc-kyb", "en")!.subtitle).toBe("Identity verification integration");
    expect(getCase("compliance-suite", "en")!.summary).toContain("in development");
    expect(s.contact.form.message.label).toBe("Your project or role, and timeline");
    expect(s.contact.form.privacy).toBe('Your details are used only to reply. See the <a href="/privacy" data-nav="">privacy notice</a>.');
    expect(s.faq.items.slice(0, 3).map((q) => q.question)).toEqual(["What happens after I send a message?", "What should I put in the message?", "Can we talk on a call?"]);
    expect(s.notFound).toEqual({ eyebrow: "404", heading: "Page not found.", body: "The address may be mistyped, or the page has moved.", home: "Back to home", contact: "Contact" });
    expect(s.privacy.sections.map((x) => x.heading)).toEqual(["Who is responsible", "What I collect", "Why, and on what basis", "Who receives it", "Bot protection, statistics and cookies", "How long I keep it", "Your rights", "Complaints", "Changes"]);
    expect(JSON.stringify(s.privacy)).toContain("Cal.com manages call bookings");
  });

  it("never shows Cal.com to the visitor outside the privacy notice", () => {
    for (const lang of LANGS) {
      const { privacy: _notice, ...rest } = getSite(lang);
      expect(JSON.stringify({ rest, cases: getCases(lang) })).not.toMatch(/cal\.com/i);
    }
  });

  it("keeps copy free of em dashes", () => {
    for (const lang of LANGS) expect(JSON.stringify({ site: getSite(lang), cases: getCases(lang) })).not.toContain("\u2014");
  });

  it("calls the site Max, and gives the full name only in the privacy notice, which must say who is responsible", () => {
    for (const lang of LANGS) {
      const { privacy, ...rest } = getSite(lang);
      expect(rest.name).toBe("Max");
      expect(rest.footer.copyright).toBe("\u00a9 2026 Max");
      const all = JSON.stringify({ rest, cases: getCases(lang), meta: getPaths().map((p) => getPageMeta(p.page, lang)) });
      expect(all).not.toMatch(/Maximilien|Avit/);
      expect(JSON.stringify(privacy)).toContain("Maximilien Avit");
    }
  });

  it("has alt text for every illustration in every language", () => {
    for (const lang of LANGS) for (const key of illustrationKeys) expect(getAltText(key, lang).length, `${lang} ${key}`).toBeGreaterThan(20);
  });

  it("has the title and description of the copy reference for every page and language", () => {
    expect(getPageMeta("home", "en").title).toBe("Software engineering for regulated crypto firms | KHS Digital");
    expect(getPageMeta("home", "fr").title).toBe("Ingénierie logicielle pour les acteurs crypto régulés | KHS Digital");
    expect(getPageMeta("privacy", "es").title).toBe("Privacidad | Max");
    expect(getPageMeta("not-found", "fr").title).toBe("Page introuvable | Max");
    for (const lang of LANGS) {
      for (const c of getCases(lang)) expect(getPageMeta(c.slug, lang).title).toMatch(/ \| Max$/);
      for (const { page } of getPaths()) {
        expect(getPageMeta(page, lang).title.length, `${lang} ${page}`).toBeGreaterThan(5);
        expect(getPageMeta(page, lang).description.length, `${lang} ${page}`).toBeGreaterThan(40);
      }
      expect(getJobTitle(lang).length).toBeGreaterThan(5);
    }
  });

  it("puts English at the root and the other languages under their prefix", () => {
    expect(localHref("en", "/")).toBe("/");
    expect(localHref("fr", "/")).toBe("/fr");
    expect(localHref("es", "/contact")).toBe("/es/contact");
    expect(getSite("fr").nav.contact.href).toBe("/fr/contact");
    expect(getSite("es").footer.privacy.href).toBe("/es/privacy");
    expect(getCase("kyc-kyb", "fr")!.href).toBe("/fr/case-studies/kyc-kyb");
    // links to other sites are left alone
    expect(getSite("fr").footer.github.href).toBe(getSite("en").footer.github.href);
  });

  it("uses the production domain as the base URL", () => {
    expect(getSite("en").baseUrl).toBe("https://khsdigital.com");
  });
});
