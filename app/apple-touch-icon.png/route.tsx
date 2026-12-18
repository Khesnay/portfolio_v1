import { ImageResponse } from "next/og";
import { ogFonts } from "@/lib/og";

export const dynamic = "force-static";

export async function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f1108", color: "#d9f27f", fontFamily: "IBM Plex Sans", fontSize: 124 }}>M</div>
    ),
    { width: 180, height: 180, fonts: await ogFonts() },
  );
}
