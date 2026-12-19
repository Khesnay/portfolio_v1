import type { Metadata } from "next";
import { HomeView } from "@/components/views/HomeView";
import { langOf } from "@/lib/lang-params";
import { pageMetadata } from "@/lib/metadata";

type Params = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => pageMetadata("home", "/", await langOf(params));

export default async function Page({ params }: Params) {
  return <HomeView lang={await langOf(params)} />;
}
