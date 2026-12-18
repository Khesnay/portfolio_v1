import { readFile } from "node:fs/promises";
import path from "node:path";

const file = (pkg: string, name: string) => readFile(path.join(process.cwd(), "node_modules/@fontsource", pkg, "files", name));

/** Site fonts for build-time images (woff, which the image renderer reads). */
export async function ogFonts() {
  const [sans, mono] = await Promise.all([file("ibm-plex-sans", "ibm-plex-sans-latin-500-normal.woff"), file("ibm-plex-mono", "ibm-plex-mono-latin-500-normal.woff")]);
  return [
    { name: "IBM Plex Sans", data: sans, weight: 500 as const, style: "normal" as const },
    { name: "IBM Plex Mono", data: mono, weight: 500 as const, style: "normal" as const },
  ];
}
