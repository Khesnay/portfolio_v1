type Entry = { id: string; label: string; level: 2 | 3 };

/** The case study scroll index, as markup only: wireToc() in lib/proto.ts marks the active entry and scrolls to it. */
export function ScrollIndex({ entries, label }: { entries: Entry[]; label: string }) {
  return (
    <nav className="toc" aria-label={label} style={{ "--n": entries.length } as React.CSSProperties}>
      {entries.map((e, i) => (
        // site: the first entry is current from the start, as wireToc() marks it at the top of the page, so the
        // column is measured before the first paint with the row heights it will have
        <a key={e.id} href={`#${e.id}`} data-target={e.id} className={`l${e.level}${i === 0 ? " on" : ""}`}>
          <i></i>
          <span>{e.label}</span>
        </a>
      ))}
    </nav>
  );
}
