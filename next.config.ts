import type { NextConfig } from "next";

// Static export: every page is prebuilt HTML served by Workers static assets.
// The only server code is worker/index.ts, which handles POST /api/message.
const config: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
};

export default config;
