import type { ReactNode } from "react";

/** A part of a page that is folded, under a heading of its own. Its look is in app/styles/page.css. */
export function Fold({
  id,
  title,
  note,
  onOpen,
  children,
}: {
  id: string;
  title: string;
  /** How much is in it. */
  note: ReactNode;
  /** Each time it is opened, for what is fetched only then. */
  onOpen?: () => void;
  children: ReactNode;
}) {
  return (
    <details
      className="fold"
      {...(onOpen && { onToggle: (event) => event.currentTarget.open && onOpen() })}
    >
      <summary>
        <h3 id={id}>{title}</h3>
        <span>{note}</span>
      </summary>
      {children}
    </details>
  );
}
