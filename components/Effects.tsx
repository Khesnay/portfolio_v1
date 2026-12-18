"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { prefersReducedMotion } from "@/lib/webgl";

const NS = "http://www.w3.org/2000/svg";
const PERIOD = 1800;

type Dot = { c: SVGCircleElement; p: SVGPathElement; L: number; shift: number };
type DotSet = { dots: Dot[]; visible: boolean };

/** Which paths count as connectors: the prototype's rule, unchanged. */
function connectors(svg: SVGSVGElement): SVGPathElement[] {
  const paths = [...svg.querySelectorAll("path")].filter((p) => !/^card/.test(p.id));
  const boxes = paths
    .filter((p) => p.getAttribute("fill") && p.getAttribute("fill") !== "none")
    .map((p) => p.getBBox())
    .filter((b) => b.width * b.height > 1500);
  const inside = (a: DOMRect, b: DOMRect) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.width <= b.x + b.width + 1 && a.y + a.height <= b.y + b.height + 1;
  return paths.filter((p) => {
    if (!(p.getAttribute("stroke") && !p.getAttribute("fill")) || /[ZC]/.test(p.getAttribute("d") ?? "")) return false;
    if (parseFloat(p.getAttribute("stroke-opacity") || "1") < 0.5) return false;
    const bb = p.getBBox();
    if (Math.max(bb.width, bb.height) <= 16 || p.getTotalLength() <= 24) return false;
    return !boxes.some((b) => inside(bb, b));
  });
}

/**
 * Page effects that need the rendered DOM: headings and blocks revealing as they
 * enter the viewport, and dots travelling along illustration connectors.
 * Re-run on every navigation. Everything stops under reduced motion.
 */
export function Effects() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.getElementById("main");
    if (!root) return;
    const reduce = prefersReducedMotion();

    // reveals
    const targets = [...root.querySelectorAll<HTMLElement>("[data-split], .rv")];
    let io: IntersectionObserver | null = null;
    if (reduce || typeof IntersectionObserver === "undefined") targets.forEach((el) => el.classList.add("in"));
    else {
      io = new IntersectionObserver(
        (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io?.unobserve(e.target); } }),
        { rootMargin: "0px 0px -8% 0px" },
      );
      targets.forEach((el) => io!.observe(el));
    }
    if (reduce) return () => io?.disconnect();

    // travelling dots, at full opacity: nothing fades in or out
    const sets: DotSet[] = [];
    const vis = new IntersectionObserver(
      (es) => es.forEach((e) => { const s = (e.target as SVGSVGElement & { _set?: DotSet })._set; if (s) s.visible = e.isIntersecting; }),
      { rootMargin: "80px" },
    );
    const added: SVGCircleElement[] = [];
    root.querySelectorAll<SVGSVGElement>(".art svg").forEach((svg, si) => {
      const dots = connectors(svg).map((p, j) => {
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("r", "2.6");
        c.setAttribute("fill", p.getAttribute("stroke") ?? "#F3F1EA");
        c.setAttribute("aria-hidden", "true");
        p.parentNode?.appendChild(c);
        added.push(c);
        return { c, p, L: p.getTotalLength(), shift: j * 310 + si * 170 };
      });
      if (dots.length) {
        const set = { dots, visible: false };
        sets.push(set);
        (svg as SVGSVGElement & { _set?: DotSet })._set = set;
        vis.observe(svg);
      }
    });

    let clock = 0, last: number | null = null, raf = 0;
    const tick = (now: number) => {
      if (last !== null) clock += now - last;
      last = now;
      for (const s of sets) {
        if (!s.visible) continue;
        for (const d of s.dots) {
          const pt = d.p.getPointAtLength((((clock + d.shift) % PERIOD) / PERIOD) * d.L);
          d.c.setAttribute("cx", String(pt.x));
          d.c.setAttribute("cy", String(pt.y));
        }
      }
      raf = requestAnimationFrame(tick);
    };
    const onVisibility = () => { cancelAnimationFrame(raf); last = null; if (!document.hidden) raf = requestAnimationFrame(tick); };
    tick(performance.now());
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      io?.disconnect();
      vis.disconnect();
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      added.forEach((c) => c.remove());
    };
  }, [pathname]);

  return null;
}
