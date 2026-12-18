import type { MetadataRoute } from "next";
import { getCases, getSite } from "@/content";
import { isStaging } from "@/lib/site-env";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  if (isStaging) return [];
  const base = getSite().baseUrl;
  return ["/", ...getCases().map((c) => c.href), "/contact"].map((path) => ({ url: `${base}${path === "/" ? "" : path}` }));
}
