import { fitRail } from "@/lib/rail";

/**
 * Fits the side column while the page is read, before the first paint: the pages are static HTML, and the
 * site's script only runs once React has started. Placed straight after the column. go() in lib/proto.ts
 * fits it again on every page change, on resize and when the fonts are in.
 */
export function RailFit() {
  return <script dangerouslySetInnerHTML={{ __html: `(${fitRail.toString()})()` }} />;
}
