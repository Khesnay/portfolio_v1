import type { Metadata } from "next";
import { PrivacyView } from "@/components/views/PrivacyView";
import { langOf } from "@/lib/lang-params";
import { pageMetadata } from "@/lib/metadata";

type Params = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => pageMetadata("privacy", "/privacy", await langOf(params));

export default async function Page({ params }: Params) {
  return <PrivacyView lang={await langOf(params)} />;
}
