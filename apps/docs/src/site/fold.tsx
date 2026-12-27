import type { ReactNode } from "react";

/** A part of a page that is folded, under a heading of its own. Its look is in app/styles/page.css. */
export function Fold({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  /** How much is in it. */
  note: ReactNode;
  children: ReactNode;
}) {
  return (
    <details className="fold">
      <summary>
        <h3 id={id}>{title}</h3>
        <span>{note}</span>
      </summary>
      {children}
    </details>
  );
}
