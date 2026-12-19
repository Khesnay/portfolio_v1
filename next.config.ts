import type { NextConfig } from "next";

// Static export: every page is prebuilt HTML served by Workers static assets.
// The only server code is worker/index.ts: POST /api/message, GET /api/slots and POST /api/book.
const config: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
};

export default config;
