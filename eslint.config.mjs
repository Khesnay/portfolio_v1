import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  // a leading underscore marks a value that is taken out on purpose and not used
  { rules: { "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }] } },
  { ignores: [".next/**", "out/**", "_handoff/**", "handoff/**", "node_modules/**", "playwright-report/**", "test-results/**", ".wrangler/**", "next-env.d.ts"] },
];

export default config;
