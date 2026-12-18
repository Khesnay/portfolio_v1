import { getAltText, getIllustration, type IllustrationKey } from "@/content";
import { labelSvg, uniquifySvg } from "@/lib/svg";

type Props = { k: IllustrationKey; instance: string; className?: string };

/** An inline illustration. The dots on its connectors are added by Effects. */
export function Art({ k, instance, className = "art" }: Props) {
  const html = labelSvg(uniquifySvg(getIllustration(k), instance), getAltText(k));
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
