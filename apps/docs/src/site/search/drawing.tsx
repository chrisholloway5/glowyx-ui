import { cn } from "cn";
import { useEffect, useState } from "react";
import { iconCategory } from "../../content/icon-word.ts";
import { loadShapes, shapesHere } from "../icons/load";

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

/** A drawing by its id and the title of its category. Empty until the category's file has come. */
export function IconDrawing({
  id,
  category,
  className,
}: {
  id: string;
  category: string;
  className?: string;
}) {
  const file = iconCategory(category);
  const [, setCome] = useState("");
  useEffect(() => {
    if (shapesHere("outline", file)) return;
    return fetchAtRest(
      () => loadShapes("outline", file),
      () => setCome(file),
    );
  }, [file]);
  const { stroke, fill } = shapesHere("outline", file)?.[id] ?? {};
  return <Outline drawing={[stroke?.d ?? "", fill ?? ""]} className={className} />;
}
