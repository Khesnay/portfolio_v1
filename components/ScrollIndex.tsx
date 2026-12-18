"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/webgl";

type Entry = { id: string; label: string; level: 2 | 3 };

/** The case study scroll index: one bar per section and subsection, the active one long and labelled. */
export function ScrollIndex({ entries, label }: { entries: Entry[]; label: string }) {
  const [active, setActive] = useState(0);
  const frame = useRef(0);

  useEffect(() => {
    const mark = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        let cur = 0;
        entries.forEach((e, i) => {
          const el = document.getElementById(e.id);
          if (el && el.getBoundingClientRect().top < innerHeight * 0.35) cur = i;
        });
        setActive(cur);
      });
    };
    mark();
    addEventListener("scroll", mark, { passive: true });
    addEventListener("resize", mark);
    return () => { cancelAnimationFrame(frame.current); removeEventListener("scroll", mark); removeEventListener("resize", mark); };
  }, [entries]);

  const go = (e: React.MouseEvent, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <nav className="toc" aria-label={label}>
      {entries.map((e, i) => (
        <a key={e.id} href={`#${e.id}`} className={`l${e.level}${i === active ? " on" : ""}`} aria-current={i === active ? "location" : undefined} onClick={(ev) => go(ev, e.id)}>
          <i aria-hidden="true"></i>
          <span>{e.label}</span>
        </a>
      ))}
    </nav>
  );
}
