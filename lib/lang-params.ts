import { notFound } from "next/navigation";
import { isLang, LANGS, type Lang } from "@/content";

/** The languages that live under a prefix: every one but English. */
export const otherLangs = () => LANGS.filter((l) => l !== "en").map((lang) => ({ lang }));

/** The language of a /[lang]/ route. Anything that is not one of the site's languages is a 404. */
export async function langOf(params: Promise<{ lang: string }>): Promise<Lang> {
  const { lang } = await params;
  if (!isLang(lang) || lang === "en") notFound();
  return lang;
}
