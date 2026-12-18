import type { Metadata } from "next";
import { getPageMeta, getSite } from "@/content";

type Page = Parameters<typeof getPageMeta>[0];

/** Title, description, canonical URL and social cards for a page. */
export function pageMetadata(page: Page, path: string): Metadata {
  const { title, description } = getPageMeta(page);
  const site = getSite();
  const image = { url: `/og/${page}.png`, width: 1200, height: 630, alt: title };
  return {
    title: { absolute: title },
    description: description || undefined,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: site.name, title, description: description || undefined, url: path, locale: "en_GB", images: [image] },
    twitter: { card: "summary_large_image", title, description: description || undefined, images: [image.url] },
  };
}
