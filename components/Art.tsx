import { getAltText, getIllustration, type IllustrationKey, type Lang } from "@/content";
import { labelSvg, uniquifySvg } from "@/lib/svg";

type Props = { k: IllustrationKey; lang: Lang; instance: string; className?: string };

/** An inline diagram, with its labels in the page language. wireDots() in lib/proto.ts adds the dots on its connectors. */
export function Art({ k, lang, instance, className = "art" }: Props) {
  const html = labelSvg(uniquifySvg(getIllustration(k, lang), instance), getAltText(k, lang));
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
