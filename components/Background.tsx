"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { BACKGROUND_FS } from "@/lib/shaders";
import { makeProgram, prefersReducedMotion } from "@/lib/webgl";

type Accent = "acid" | "blue" | "lilac";
type Rgb = [number, number, number];
type Props = {
  colours: Record<"home" | "contact" | Accent, Rgb[]>;
  angles: Record<string, number>;
  accents: Record<string, Accent>;
};
type Scene = { accent: Accent; colours: Rgb[]; angle: number };

/** The accent, gradient colours and gradient direction for a path (the prototype's rule). */
function sceneFor(pathname: string, { colours, angles, accents }: Props): Scene {
  const slug = /^\/case-studies\/([^/]+)\/?$/.exec(pathname)?.[1];
  const accent = (slug && accents[slug]) || "acid";
  const key = slug ?? (pathname === "/" ? "home" : pathname.replace(/^\/|\/$/g, ""));
  const own = key === "home" || key === "contact" ? colours[key] : undefined;
  return { accent, colours: slug && accents[slug] ? colours[accent] : (own ?? colours.acid), angle: angles[key] ?? angles.home ?? 0 };
}

/**
 * The page background: a moving gradient with grain in the page's colours.
 * Rendered at reduced resolution, eased between pages, paused when the tab is hidden.
 * Without WebGL the canvas keeps its flat CSS background.
 */
export function Background(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname() ?? "/";
  const target = useRef<Scene>(sceneFor(pathname, props));

  useEffect(() => {
    const scene = sceneFor(pathname, props);
    document.documentElement.dataset.acc = scene.accent;
    target.current = scene;
    // under reduced motion nothing is animating, so draw the new page's still frame
    (ref.current as (HTMLCanvasElement & { _redraw?: () => void }) | null)?._redraw?.();
  }, [pathname, props]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false });
    if (!gl) return;
    const prog = makeProgram(gl, BACKGROUND_FS);
    if (!prog) return;
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = U("uRes"), uT = U("uT"), uA = U("uA"), uB = U("uB"), uC = U("uC"), uAng = U("uAng");
    const reduce = prefersReducedMotion();
    const cur = target.current.colours.map((c) => [...c]);
    let ang = target.current.angle;
    let t = 40, last = performance.now(), raf = 0, drawn = false;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!reduce) t += dt;
      const goal = target.current.colours;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const row = cur[i]!, g = goal[i]![j]!;
        row[j] = reduce ? g : row[j]! + (g - row[j]!) * Math.min(1, dt * 2.5);
      }
      // turn the gradient the short way round
      const d = target.current.angle - ang, turn = Math.atan2(Math.sin(d), Math.cos(d));
      ang = reduce ? target.current.angle : ang + turn * Math.min(1, dt * 1.8);
      const s = Math.min(devicePixelRatio || 1, 1.5) * 0.6, w = Math.round(innerWidth * s), h = Math.round(innerHeight * s);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uT, t);
      gl.uniform3fv(uA, cur[0]!); gl.uniform3fv(uB, cur[1]!); gl.uniform3fv(uC, cur[2]!);
      gl.uniform1f(uAng, ang);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      drawn = true;
      if (!reduce && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const start = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); };
    const onVisibility = () => { if (document.hidden) cancelAnimationFrame(raf); else if (!reduce || !drawn) start(); };
    // under reduced motion, draw one still frame per page and on resize
    const redraw = () => { if (reduce) start(); };
    start();
    document.addEventListener("visibilitychange", onVisibility);
    addEventListener("resize", redraw);
    const unsub = () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", onVisibility); removeEventListener("resize", redraw); };
    (canvas as HTMLCanvasElement & { _redraw?: () => void })._redraw = redraw;
    return unsub;
  }, []);

  return <canvas id="bg" ref={ref} aria-hidden="true" />;
}
