import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Background } from "@/components/Background";
import { Effects } from "@/components/Effects";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getBackgrounds, getCases, getSite } from "@/content";
import { CF_BEACON_TOKEN, isStaging } from "@/lib/site-env";
import "./globals.css";

const sans = localFont({
  variable: "--font-sans",
  display: "swap",
  src: [
    { path: "../node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2", weight: "400" },
    { path: "../node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff2", weight: "500" },
  ],
});
const mono = localFont({
  variable: "--font-mono",
  display: "swap",
  src: [
    { path: "../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2", weight: "400" },
    { path: "../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2", weight: "500" },
  ],
});
const head = localFont({
  variable: "--font-head",
  display: "swap",
  src: [
    { path: "../node_modules/@fontsource/rajdhani/files/rajdhani-latin-500-normal.woff2", weight: "500" },
    { path: "../node_modules/@fontsource/rajdhani/files/rajdhani-latin-600-normal.woff2", weight: "600" },
  ],
});

const site = getSite();

export const metadata: Metadata = {
  metadataBase: new URL(site.baseUrl),
  title: site.name,
  // Staging never gets indexed. Production pages are indexable unless a page says otherwise.
  robots: isStaging ? { index: false, follow: false } : { index: true, follow: true },
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }], apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }] },
};

export const viewport: Viewport = { themeColor: "#0f1108", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const cases = getCases();
  const accents = Object.fromEntries(cases.map((c) => [c.slug, c.accent]));
  const bg = getBackgrounds();
  return (
    <html lang="en" data-acc="acid" className={`${sans.variable} ${mono.variable} ${head.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Background colours={bg.colours} angles={bg.angles} accents={accents} />
        <Header
          availability={site.availability}
          nav={site.nav}
          cases={cases.map((c) => ({ slug: c.slug, title: c.title, subtitle: c.subtitle, colour: c.colour, href: c.href }))}
        />
        <main id="main" className="page-in">{children}</main>
        <Footer />
        <Effects />
        {CF_BEACON_TOKEN ? (
          <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token: CF_BEACON_TOKEN })} />
        ) : null}
      </body>
    </html>
  );
}
