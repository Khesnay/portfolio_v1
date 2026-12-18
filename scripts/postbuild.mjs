// Runs after `next build`. Writes out/_headers, which Workers static assets applies to every file.
// Staging also tells search engines not to index it.
import { writeFile } from "node:fs/promises";

const staging = process.env.NEXT_PUBLIC_SITE_ENV === "staging";
const lines = [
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
await writeFile(new URL("../out/_headers", import.meta.url), lines.join("\n"));
console.log(`wrote out/_headers (${staging ? "staging, noindex" : "production"})`);
