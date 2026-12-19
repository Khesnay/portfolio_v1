// The diagrams a page uses, exported from Figma and taken from the prototype by scripts/sync-handoff.mjs.
// They are rendered inline so the travelling dots can follow their connector paths.
import data from "./generated/illustrations.json";

export type IllustrationKey = keyof typeof data;

export const illustrations: Record<IllustrationKey, string> = data;

export const illustrationKeys = Object.keys(data) as IllustrationKey[];
