import type { MetadataRoute } from "next";
import { getSite } from "@/content";
import { isStaging } from "@/lib/site-env";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  if (isStaging) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${getSite("en").baseUrl}/sitemap.xml` };
}
