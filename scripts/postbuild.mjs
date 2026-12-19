// Runs after `next build`, on the static export in ./out:
//   1. moves each language's not-found page to 404.html, which the host serves with a 404 status
//      for any address that is not a page (the nearest 404.html up the folder tree wins);
//   2. writes _redirects, so /book goes to the booking section of Contact;
//   3. writes _headers, applied to every file. Staging also tells search engines not to index it.
import { readdir, rename, rm, writeFile } from "node:fs/promises";

const out = new URL("../out/", import.meta.url);
const staging = process.env.NEXT_PUBLIC_SITE_ENV === "staging";
const LANGS = ["", "fr/", "es/"]; // English at the root, then the prefixed languages

for (const dir of LANGS) {
  await rename(new URL(`${dir}not-found-page.html`, out), new URL(`${dir}404.html`, out));
  // what Next writes for client-side navigation to the page; nothing links to it
  await rm(new URL(`${dir}not-found-page.txt`, out), { force: true });
  await rm(new URL(`${dir}not-found-page`, out), { force: true, recursive: true });
}
const left = (await readdir(out, { recursive: true })).filter((f) => f.includes("not-found-page"));
if (left.length) throw new Error(`not-found-page files left in the export: ${left.join(", ")}`);

const redirects = LANGS.map((dir) => `/${dir}book /${dir}contact#book 301`);
await writeFile(new URL("_redirects", out), redirects.join("\n") + "\n");

const headers = [
  "/*",
  "  X-Content-Type-Options: nosniff",
  "  Referrer-Policy: strict-origin-when-cross-origin",
  "  X-Frame-Options: DENY",
  "  Permissions-Policy: camera=(), microphone=(), geolocation=()",
  ...(staging ? ["  X-Robots-Tag: noindex, nofollow"] : []),
  "",
  "/_next/static/*",
  "  Cache-Control: public, max-age=31536000, immutable",
  "",
];
await writeFile(new URL("_headers", out), headers.join("\n"));
console.log(`wrote out/404.html for ${LANGS.length} languages, out/_redirects and out/_headers (${staging ? "staging, noindex" : "production"})`);
