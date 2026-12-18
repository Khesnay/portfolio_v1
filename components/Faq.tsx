"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Split } from "./Split";

type Props = { heading: string; body: string; items: { question: string; answer: string }[] };

/** One answer open at a time. Every answer reserves the height of the longest, so the card never resizes. */
export function Faq({ heading, body, items }: Props) {
  const [open, setOpen] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/:/g, "");

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const size = () => {
      el.style.removeProperty("--qh");
      const h = Math.max(...[...el.querySelectorAll<HTMLElement>(".a p")].map((p) => p.offsetHeight));
      el.style.setProperty("--qh", `${h}px`);
    };
    size();
    addEventListener("resize", size);
    document.fonts?.ready.then(size).catch(() => {});
    return () => removeEventListener("resize", size);
  }, []);

  return (
    <div className="faq glass rv" ref={box}>
      <div className="l">
        <Split as="h2" text={heading} />
        <p>{body}</p>
      </div>
      <div className="r">
        {items.map((it, i) => (
          <div key={i} className={`q${i === open ? " open" : ""}`}>
            <h3 style={{ margin: 0, font: "inherit" }}>
              <button type="button" aria-expanded={i === open} aria-controls={`${uid}a${i}`} id={`${uid}q${i}`} onClick={() => setOpen(i)}>
                <span>{it.question}</span>
                <i aria-hidden="true"></i>
              </button>
            </h3>
            <div className="a" id={`${uid}a${i}`} role="region" aria-labelledby={`${uid}q${i}`} inert={i !== open}>
              <div><p>{it.answer}</p></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
