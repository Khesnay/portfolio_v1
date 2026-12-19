import type { MetadataRoute } from "next";
import { getPaths, getSite, LANGS, localHref } from "@/content";
import { isStaging } from "@/lib/site-env";

export const dynamic = "force-static";

/** Every page in English, French and Spanish, each entry naming its two translations. */
export default function sitemap(): MetadataRoute.Sitemap {
  if (isStaging) return [];
  const base = getSite("en").baseUrl;
  const abs = (path: string) => `${base}${path === "/" ? "" : path}`;
  return getPaths().flatMap(({ path }) => {
    const languages = Object.fromEntries(LANGS.map((l) => [l, abs(localHref(l, path))]));
    return LANGS.map((l) => ({ url: abs(localHref(l, path)), alternates: { languages } }));
  });
}
