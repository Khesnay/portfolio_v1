import { Shell } from "@/components/Shell";
import { langOf, otherLangs } from "@/lib/lang-params";
import { baseMetadata, baseViewport } from "@/lib/metadata";
import "../globals.css";

export const metadata = baseMetadata;
export const viewport = baseViewport;
export const dynamicParams = false;
export const generateStaticParams = otherLangs;

export default async function LanguageLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  return <Shell lang={await langOf(params)}>{children}</Shell>;
}
