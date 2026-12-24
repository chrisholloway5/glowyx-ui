import { cn } from "cn";
import { useEffect, useState } from "react";
import { type Drawings, loadDrawings } from "./rows";

/** One of our own drawings in outline, from its lines and its filled parts. */
export function Outline({
  drawing: [lines, filled],
  className,
}: {
  drawing: readonly [lines: string, filled: string];
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("shrink-0", className)}
    >
      {lines && <path d={lines} />}
      {filled && <path d={filled} fill="currentColor" stroke="none" />}
    </svg>
  );
}

/** The files that are here, so that a row that comes back has its drawing at once. */
const here = new Map<string, Drawings>();

/** A drawing by its id, from the file of its category. Empty until that has come. */
export function IconDrawing({
  id,
  category,
  className,
}: {
  id: string;
  category: string;
  className?: string;
}) {
  const [, setCome] = useState("");
  useEffect(() => {
    if (here.has(category)) return;
    let gone = false;
    loadDrawings(category).then(
      (drawings) => {
        here.set(category, drawings);
        if (!gone) setCome(category);
      },
      // The name says which it is.
      () => {},
    );
    return () => {
      gone = true;
    };
  }, [category]);
  return <Outline drawing={here.get(category)?.[id] ?? ["", ""]} className={className} />;
}
