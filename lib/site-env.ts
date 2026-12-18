import publicConfig from "@/config/public.json";

// Build-time settings. Staging and production are separate builds of the same code.
// Public values live in config/public.json. An environment variable overrides them for one build.
export const SITE_ENV = process.env.NEXT_PUBLIC_SITE_ENV === "staging" ? "staging" : "production";
export const isStaging = SITE_ENV === "staging";
/** Public Turnstile site key. Without it the form fails closed. */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || publicConfig.turnstileSiteKey;
/** Cloudflare Web Analytics token. Without it, rely on the zone's automatic setup. */
export const CF_BEACON_TOKEN = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN || publicConfig.cfBeaconToken;
