import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseView } from "@/components/views/CaseView";
import { getCase, getCases } from "@/content";
import { langOf, otherLangs } from "@/lib/lang-params";
import { pageMetadata } from "@/lib/metadata";

type Params = { params: Promise<{ lang: string; slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => otherLangs().flatMap(({ lang }) => getCases(lang).map((c) => ({ lang, slug: c.slug })));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const lang = await langOf(params);
  const c = getCase((await params).slug, lang);
  return c ? pageMetadata(c.slug, `/case-studies/${c.slug}`, lang) : {};
}

export default async function Page({ params }: Params) {
  const lang = await langOf(params);
  const c = getCase((await params).slug, lang);
  if (!c) notFound();
  return <CaseView c={c} lang={lang} />;
}
