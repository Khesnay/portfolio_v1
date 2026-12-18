// The Cal.com inline embed, loaded only when "Book a call" is chosen.
// Adapted from Cal.com's embed snippet: https://cal.com/docs/developing/guides/embeds/embed-events
type CalFn = ((...args: unknown[]) => void) & { loaded?: boolean; ns: Record<string, CalFn>; q: unknown[][] };
declare global { interface Window { Cal?: CalFn } }

const ORIGIN = "https://app.cal.com";
const SRC = `${ORIGIN}/embed/embed.js`;

function ensureCal(): CalFn {
  if (window.Cal) return window.Cal;
  const push = (fn: CalFn, args: unknown[]) => fn.q.push(args);
  const cal = function (...args: unknown[]) {
    const self = window.Cal!;
    if (!self.loaded) {
      self.ns = {};
      self.q = self.q || [];
      const s = document.createElement("script");
      s.src = SRC;
      s.async = true;
      document.head.appendChild(s);
      self.loaded = true;
    }
    if (args[0] === "init") {
      const namespace = args[1];
      const api = function (...a: unknown[]) { push(api, a); } as CalFn;
      api.q = [];
      if (typeof namespace === "string") {
        self.ns[namespace] = self.ns[namespace] || api;
        push(self.ns[namespace]!, args);
        push(self, ["initNamespace", namespace]);
      } else push(self, args);
      return;
    }
    push(self, args);
  } as CalFn;
  cal.q = [];
  cal.ns = {};
  window.Cal = cal;
  return cal;
}

export function mountCalInline(el: HTMLElement, calLink: string, accent: string) {
  const ns = "call";
  const cal = ensureCal();
  if (!cal.ns[ns]) cal("init", ns, { origin: ORIGIN });
  const api = cal.ns[ns]!;
  api("inline", { elementOrSelector: el, calLink, config: { layout: "month_view", theme: "dark" } });
  api("ui", { theme: "dark", hideEventTypeDetails: false, layout: "month_view", cssVarsPerTheme: { dark: { "cal-brand": accent } } });
}
