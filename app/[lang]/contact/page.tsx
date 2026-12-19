import type { Metadata } from "next";
import { ContactView } from "@/components/views/ContactView";
import { langOf } from "@/lib/lang-params";
import { pageMetadata } from "@/lib/metadata";

type Params = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => pageMetadata("contact", "/contact", await langOf(params));

export default async function Page({ params }: Params) {
  return <ContactView lang={await langOf(params)} />;
}
