import type { JSX } from "react";

type Props = { as: "h1" | "h2" | "h3"; text: string; id?: string; className?: string };

/** A heading that reveals word by word. Split at build time, so there is no layout shift. */
export function Split({ as: Tag, text, id, className }: Props): JSX.Element {
  const words = text.split(" ");
  return (
    <Tag id={id} className={className} data-split="">
      {words.map((w, i) => (
        <span key={i}>
          <span className="w" style={{ "--i": i } as React.CSSProperties}>
            {w}
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}
