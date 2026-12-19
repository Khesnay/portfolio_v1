import { describe, expect, it } from "vitest";
import { getCases, getIllustration, getSite, LANGS, missingTranslations, tr } from "@/content";
import i18n from "@/content/generated/i18n.json";
import { illustrationKeys } from "@/content/illustrations";
import { altText, siteStrings } from "@/content/site-strings";

const others = LANGS.filter((l) => l !== "en");

/** Every string of a content object, with the path that leads to it. */
const strings = (v: unknown, path = ""): [string, string][] =>
  typeof v === "string" ? [[path, v]] : Array.isArray(v) ? v.flatMap((x, i) => strings(x, `${path}[${i}]`)) : typeof v === "object" && v !== null ? Object.entries(v).flatMap(([k, x]) => strings(x, `${path}.${k}`)) : [];

describe("French and Spanish", () => {
  it("has a translation for every string the site shows: a gap would fall back to English, and fails here", () => {
    for (const lang of others) { getSite(lang); getCases(lang); }
    expect(missingTranslations()).toEqual([]);
  });

  it("records a missing key and falls back to English", () => {
    const before = missingTranslations().length;
    expect(tr("fr", "A sentence nobody translated.")).toBe("A sentence nobody translated.");
    expect(missingTranslations()).toContain("fr: A sentence nobody translated.");
    expect(missingTranslations()).toHaveLength(before + 1);
  });

  it.each(others)("translates the %s pages instead of repeating the English", (lang) => {
    const en = new Map(strings({ site: getSite("en"), cases: getCases("en") }));
    const same = strings({ site: getSite(lang), cases: getCases(lang) }).filter(([path, text]) => en.get(path) === text && /[a-z]{4,} [a-z]{4,} [a-z]{4,}/.test(text));
    // sentences that are the same in both: official names of rules and standards, kept as published
    expect(same.filter(([path]) => !/\.items\[\d+\]\.title$/.test(path))).toEqual([]);
  });

  it("has the same keys in both languages, here and in the reference file", () => {
    expect(Object.keys(i18n.es).sort()).toEqual(Object.keys(i18n.fr).sort());
    expect(Object.keys(siteStrings.es).sort()).toEqual(Object.keys(siteStrings.fr).sort());
    for (const lang of LANGS) expect(Object.keys(altText[lang]).sort()).toEqual([...illustrationKeys].sort());
  });

  it("keeps the placeholders of the booking sentences", () => {
    for (const lang of LANGS) {
      const { ui } = getSite(lang).book;
      expect(ui.inZone).toContain("{z}");
      expect(ui.length).toContain("{z}");
      expect(ui.invite).toContain("{e}");
    }
  });

  it("points the links inside translated sentences at the page in the same language", () => {
    expect(getSite("fr").contact.form.privacy).toContain('href="/fr/privacy"');
    expect(getSite("es").book.ui.privacy).toContain('href="/es/privacy"');
    for (const lang of LANGS) expect(JSON.stringify(getSite(lang))).not.toMatch(/href=\\"#|data-go/);
  });

  it("translates the diagram labels and leaves codes and sample data as drawn", () => {
    const labels = (svg: string) => [...svg.matchAll(/<tspan[^>]*>([^<]*)<\/tspan>/g)].map((m) => m[1]);
    for (const lang of others) {
      for (const key of illustrationKeys) {
        const en = labels(getIllustration(key, "en")), out = labels(getIllustration(key, lang));
        expect(out, `${lang} ${key}`).toHaveLength(en.length);
        // what stays the same has no word of three letters in lower case: a code, a number, a name
        const kept = out.filter((t, i) => t === en[i] && !(t!.trim() in i18n[lang]));
        for (const t of kept) expect(t, `${lang} ${key}`).toMatch(/^[^a-z]*$|APL-|KYB-|C-0142|Ledgerfield|verdict\.updated|verification|R\.16|0x/);
      }
    }
    expect(getIllustration("cs-monitor", "fr")).toContain(">Conservation<");
    expect(getIllustration("cs-monitor", "fr")).toContain("Portefeuille &#x2192; client".replace("&#x2192;", "→"));
  });

  it("never writes a translation into a diagram as markup", () => {
    for (const lang of others) for (const key of illustrationKeys) expect(getIllustration(key, lang)).not.toMatch(/<tspan[^>]*>[^<]*<(?!\/tspan)/);
  });
});
