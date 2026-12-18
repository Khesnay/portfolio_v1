type Entry = { id: string; label: string; level: 2 | 3 };

/** The case study scroll index, as markup only: wireToc() in lib/proto.ts marks the active entry and scrolls to it. */
export function ScrollIndex({ entries, label }: { entries: Entry[]; label: string }) {
  return (
    <nav className="toc" aria-label={label}>
      {entries.map((e) => (
        <a key={e.id} href={`#${e.id}`} data-target={e.id} className={`l${e.level}`}>
          <i></i>
          <span>{e.label}</span>
        </a>
      ))}
    </nav>
  );
}
