import { describe, expect, it } from "vitest";
import { labelSvg, uniquifySvg } from "@/lib/svg";
import { getIllustration } from "@/content";

describe("uniquifySvg", () => {
  it("suffixes every id and every url(#id) reference", () => {
    const out = uniquifySvg('<svg><g id="a" clip-path="url(#c)"><linearGradient id="c"/></g></svg>', "card-1");
    expect(out).toBe('<svg><g id="a_card-1" clip-path="url(#c_card-1)"><linearGradient id="c_card-1"/></g></svg>');
  });

  it("leaves no shared ids between two copies of the same illustration", () => {
    const ids = (s: string) => [...s.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    const a = ids(uniquifySvg(getIllustration("tr-hero", "en"), "rail"));
    const b = ids(uniquifySvg(getIllustration("tr-hero", "en"), "card"));
    expect(a.length).toBeGreaterThan(0);
    expect(a.filter((id) => b.includes(id))).toEqual([]);
  });

  it("keeps every reference pointing at an id that exists", () => {
    const s = uniquifySvg(getIllustration("cs-monitor", "fr"), "x");
    const ids = new Set([...s.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
    for (const m of s.matchAll(/url\(#([^)]+)\)/g)) expect(ids.has(m[1])).toBe(true);
  });
});

describe("labelSvg", () => {
  it("adds an escaped accessible name", () => {
    expect(labelSvg('<svg viewBox="0 0 1 1"></svg>', 'A "b" & c')).toBe('<svg role="img" aria-label="A &quot;b&quot; &amp; c" focusable="false" viewBox="0 0 1 1"></svg>');
  });
});
