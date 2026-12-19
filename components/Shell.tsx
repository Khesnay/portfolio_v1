import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Route } from "@/components/Route";
import { getCases, getScenes, getSite, LANG_NAMES, LANGS, type Lang } from "@/content";
import { head, mono, sans } from "@/lib/fonts";
import { CF_BEACON_TOKEN } from "@/lib/site-env";

/**
 * The document every page sits in: header, main, footer and the script that runs the prototype's behaviour.
 * English and the other languages have their own root layout, because <html lang> differs; both render this.
 */
export function Shell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const site = getSite(lang);
  const cases = getCases(lang);
  const scenes = getScenes();
  // Sets the page accent before the first paint, so a case study or Contact never opens in Home's accent and then changes.
  const accents = Object.fromEntries(
    Object.entries(scenes).filter(([route]) => route !== "*").map(([route, s]) => [route === "home" ? "" : route === "contact" ? "/contact" : `/case-studies/${route}`, s.acc]),
  );
  const prefix = LANGS.filter((l) => l !== "en").join("|");
  const accentScript = `document.documentElement.dataset.acc=(${JSON.stringify(accents)})[location.pathname.replace(/^[/](${prefix})(?=[/]|$)/,"").replace(/[/]+$/,"")]||"acid"`;
  return (
    <html lang={lang} data-acc="acid" className={`${sans.variable} ${mono.variable} ${head.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: accentScript }} />
        <a className="skip" href="#app">{site.skip}</a>
        <canvas id="bg" aria-hidden="true"></canvas>
        <Header
          lang={lang}
          availability={site.availability}
          nav={site.nav}
          languages={LANGS.map((l) => ({ code: l, name: LANG_NAMES[l] }))}
          cases={cases.map((c) => ({ slug: c.slug, title: c.title, subtitle: c.subtitle, colour: c.colour, href: c.href }))}
        />
        <main id="app" className="page-in">{children}</main>
        <Footer lang={lang} />
        <Route scenes={scenes} />
        {CF_BEACON_TOKEN ? (
          <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token: CF_BEACON_TOKEN })} />
        ) : null}
      </body>
    </html>
  );
}
