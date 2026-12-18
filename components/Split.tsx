import { Fragment, type JSX } from "react";

type Props = { as: "h1" | "h2" | "h3"; text: string; id?: string; className?: string };

/**
 * A heading that reveals word by word: the same markup the prototype's words() writes.
 * It is split when the page is built, so nothing moves when the script starts; data-done tells reveal() not to split it again.
 */
export function Split({ as: Tag, text, id, className }: Props): JSX.Element {
  const words = text.split(" ");
  return (
    <Tag id={id} className={className} data-split="" data-done="1">
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="w" style={{ "--i": i } as React.CSSProperties}>{w}</span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}
