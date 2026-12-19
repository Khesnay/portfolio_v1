import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseView } from "@/components/views/CaseView";
import { getCase, getCases } from "@/content";
import { pageMetadata } from "@/lib/metadata";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => getCases("en").map((c) => ({ slug: c.slug }));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const c = getCase((await params).slug, "en");
  return c ? pageMetadata(c.slug, `/case-studies/${c.slug}`, "en") : {};
}

export default async function Page({ params }: Params) {
  const c = getCase((await params).slug, "en");
  if (!c) notFound();
  return <CaseView c={c} lang="en" />;
}
