// Writes public/favicon.svg: an "M" in IBM Plex Sans, acid on the page background.
// The glyph is converted to a path, so the icon does not depend on the font being installed.
// Run with: node scripts/make-favicon.mjs
import { readFile, writeFile } from "node:fs/promises";
import satori from "satori";

const font = await readFile(new URL("../node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff", import.meta.url));
const svg = await satori(
  {
    type: "div",
    props: {
      style: { width: 64, height: 64, display: "flex", alignItems: "center", justifyContent: "center", background: "#0f1108", borderRadius: 14, color: "#d9f27f", fontFamily: "IBM Plex Sans", fontSize: 44 },
      children: "M",
    },
  },
  { width: 64, height: 64, fonts: [{ name: "IBM Plex Sans", data: font, weight: 500, style: "normal" }] },
);
await writeFile(new URL("../public/favicon.svg", import.meta.url), svg + "\n");
console.log("wrote public/favicon.svg", svg.length, "bytes");
