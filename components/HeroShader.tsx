"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { HALFTONE_FS } from "@/lib/shaders";
import { makeProgram, prefersReducedMotion, subscribeReducedMotion } from "@/lib/webgl";

/** The halftone chromatic shader behind the hero card, with its pause button. */
export function HeroShader({ pause, play }: { pause: string; play: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  // null follows the visitor's motion preference until they press the button
  const [choice, setChoice] = useState<boolean | null>(null);
  const reduced = useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion, () => false);
  const still = choice ?? reduced;
  const stillRef = useRef(still);
  useEffect(() => { stillRef.current = still; }, [still]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: false, antialias: false, alpha: true });
    if (!gl) return;
    const prog = makeProgram(gl, HALFTONE_FS);
    if (!prog) return;
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const set: Record<string, number> = { uDot: 4, uChroma: 0.45, uEdge: 0.25, uRound: 0, uBend: 3, uRefl: 1.5 };
    for (const k in set) gl.uniform1f(U(k), set[k]!);
    const uRes = U("uRes"), uTime = U("uTime"), uScale = U("uScale");
    let t = 15, last = performance.now(), raf = 0, visible = true, drawnSize = "";

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      const size = `${w}x${h}`;
      if (visible && !document.hidden && (!stillRef.current || size !== drawnSize)) {
        if (!stillRef.current) t += dt;
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        gl.viewport(0, 0, w, h);
        gl.uniform2f(uRes, w, h);
        gl.uniform1f(uTime, t);
        gl.uniform1f(uScale, dpr * 0.95);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        drawnSize = size;
      }
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver((es) => { visible = es[0]?.isIntersecting ?? true; });
    io.observe(canvas);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  return (
    <>
      <canvas id="ht" ref={ref} aria-hidden="true" />
      <button className="btn glass play" type="button" aria-pressed={still} onClick={() => setChoice(!still)}>
        {still ? play : pause}
      </button>
    </>
  );
}
