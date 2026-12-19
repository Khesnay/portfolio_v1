import type { Metadata } from "next";
import { NotFoundView } from "@/components/views/NotFoundView";
import { langOf } from "@/lib/lang-params";
import { notFoundMetadata } from "@/lib/metadata";

type Params = { params: Promise<{ lang: string }> };

// Built as a page, then moved to /fr/404.html and /es/404.html by scripts/postbuild.mjs.
export const generateMetadata = async ({ params }: Params): Promise<Metadata> => notFoundMetadata(await langOf(params));

export default async function Page({ params }: Params) {
  return <NotFoundView lang={await langOf(params)} />;
}
