import type { Metadata, Viewport } from "next";
import { getPageMeta, getSite, LANGS, localHref, type Lang, type PageKey } from "@/content";
import { isStaging } from "@/lib/site-env";

const OG_LOCALE: Record<Lang, string> = { en: "en_GB", fr: "fr_FR", es: "es_ES" };

/** What every page shares. Staging never gets indexed; production pages are indexable unless a page says otherwise. */
export const baseMetadata: Metadata = {
  metadataBase: new URL(getSite("en").baseUrl),
  title: getSite("en").name,
  robots: isStaging ? { index: false, follow: false } : { index: true, follow: true },
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }], apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }] },
};

export const baseViewport: Viewport = { themeColor: "#0f1108", colorScheme: "dark" };

/** The social image of a page in a language: /og/home.png, /og/fr-home.png. */
export const ogImagePath = (page: PageKey, lang: Lang) => `/og/${lang === "en" ? "" : `${lang}-`}${page}.png`;

/**
 * Title, description, social cards, one canonical address per language, and hreflang links to the same
 * page in English, French and Spanish, with English as x-default. path is the page's English path.
 */
export function pageMetadata(page: PageKey, path: string, lang: Lang): Metadata {
  const { title, description } = getPageMeta(page, lang);
  const site = getSite(lang);
  const url = localHref(lang, path);
  const image = { url: ogImagePath(page, lang), width: 1200, height: 630, alt: title };
  return {
    title: { absolute: title },
    description: description || undefined,
    alternates: {
      canonical: url,
      languages: { ...Object.fromEntries(LANGS.map((l) => [l, localHref(l, path)])), "x-default": path },
    },
    openGraph: {
      type: "website", siteName: site.name, title, description: description || undefined, url,
      locale: OG_LOCALE[lang], alternateLocale: LANGS.filter((l) => l !== lang).map((l) => OG_LOCALE[l]), images: [image],
    },
    twitter: { card: "summary_large_image", title, description: description || undefined, images: [image.url] },
  };
}

/** The 404 page: its title in the page language, and never indexed. */
export const notFoundMetadata = (lang: Lang): Metadata => ({ title: { absolute: getPageMeta("not-found", lang).title }, robots: { index: false, follow: false } });
