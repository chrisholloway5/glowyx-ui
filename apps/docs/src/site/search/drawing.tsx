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

/** Long enough that a word typed in one go asks for the files of its last letter alone. */
const REST = 100;

/**
 * Fetches something for a row once typing or the arrow keys rest on it, and hands it over unless the
 * row has gone by then. Returns what an effect returns. Without the file the row still has its name.
 */
export function fetchAtRest<T>(fetch: () => Promise<T>, use: (value: T) => void): () => void {
  let gone = false;
  const timer = setTimeout(() => {
    fetch().then(
      (value) => {
        if (!gone) use(value);
      },
      () => {},
    );
  }, REST);
  return () => {
    gone = true;
    clearTimeout(timer);
  };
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
    return fetchAtRest(
      () => loadDrawings(category),
      (drawings) => {
        here.set(category, drawings);
        setCome(category);
      },
    );
  }, [category]);
  return <Outline drawing={here.get(category)?.[id] ?? ["", ""]} className={className} />;
}
