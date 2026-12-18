import { ImageResponse } from "next/og";
import { getCases, getPageMeta, getSite } from "@/content";
import { ogFonts } from "@/lib/og";

// One 1200x630 social image per page, rendered once at build time.
export const dynamic = "force-static";
export const dynamicParams = false;

const ACCENT = { acid: "#d9f27f", blue: "#b3ddff", lilac: "#b89cf6" } as const;

const pages = () => [
  { key: "home" as const, accent: ACCENT.acid },
  ...getCases().map((c) => ({ key: c.slug, accent: ACCENT[c.accent] })),
  { key: "contact" as const, accent: ACCENT.acid },
  { key: "not-found" as const, accent: ACCENT.acid },
];

export const generateStaticParams = () => pages().map((p) => ({ name: `${p.key}.png` }));

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const page = pages().find((p) => `${p.key}.png` === name);
  if (!page) return new Response("Not found", { status: 404 });
  const site = getSite();
  // the page title without the site name, which is shown on its own line
  const title = getPageMeta(page.key).title.split(" | ").filter((part) => part !== site.name).join(" ");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#0f1108", color: "#edebe9", fontFamily: "IBM Plex Sans" }}>
        <div style={{ display: "flex", fontFamily: "IBM Plex Mono", fontSize: 30, letterSpacing: 2, textTransform: "uppercase" }}>{site.name}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 76, lineHeight: 1.08, letterSpacing: -1.5, maxWidth: 1000 }}>{title}</div>
          <div style={{ display: "flex", marginTop: 44, width: 1040, height: 4, background: page.accent }} />
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await ogFonts() },
  );
}
