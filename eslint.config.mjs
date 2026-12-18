import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: [".next/**", "out/**", "handoff/**", "node_modules/**", "playwright-report/**", "test-results/**", ".wrangler/**", "next-env.d.ts"] },
];

export default config;
