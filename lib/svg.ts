/**
 * Gives every id in an inline SVG a per-instance suffix, and rewrites the url(#id)
 * references to match, so gradients and clip paths still resolve when the same
 * illustration appears twice on a page.
 */
export function uniquifySvg(svg: string, instance: string): string {
  const suffix = instance.replace(/[^a-zA-Z0-9_-]/g, "-");
  return svg
    .replace(/\bid="([^"]+)"/g, (_m, id: string) => `id="${id}_${suffix}"`)
    .replace(/url\(#([^)]+)\)/g, (_m, id: string) => `url(#${id}_${suffix})`);
}

/** Marks the SVG as an image with the given accessible name. */
export function labelSvg(svg: string, label: string): string {
  const safe = label.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  return svg.replace("<svg ", `<svg role="img" aria-label="${safe}" focusable="false" `);
}
