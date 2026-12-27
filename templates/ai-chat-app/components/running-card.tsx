"use client";

import type { RegisterEntry } from "@/lib/entries";
import { paint } from "@/lib/paint";

interface RunningCardProps {
  entry: RegisterEntry | undefined;
  /** Whether its question has left the view, so that somebody may want to know what it was. */
  isShown: boolean;
  onGo: (id: string) => void;
}

/** The question that an answer belongs to, on one line above it for as long as the answer is read. */
export function RunningCard({ entry, isShown, onGo }: RunningCardProps) {
  if (!entry) return null;
  return (
    <button
      type="button"
      style={paint(entry.number - 1)}
      onClick={() => onGo(entry.id)}
      // The question stands in the conversation as a heading, which a screen reader goes to by itself.
      aria-hidden={!isShown}
      tabIndex={isShown ? 0 : -1}
      aria-label={`Back to question ${entry.number}: ${entry.question}`}
      className={`absolute inset-x-0 top-0 z-2 flex h-11 items-center gap-3 rounded-t-2xl bg-(--paint) px-4 text-start text-ink outline-none transition-[translate,visibility] duration-200 ease-out focus-visible:underline focus-visible:decoration-2 focus-visible:underline-offset-4 motion-reduce:transition-none @lg/talk:px-8 forced-colors:border print:hidden ${
        isShown ? "" : "invisible -translate-y-full"
      }`}
    >
      <span className="font-extrabold font-heading tabular-nums @2xl/talk:w-9">{entry.number}</span>
      <span className="min-w-0 flex-1 truncate font-bold font-heading">{entry.question}</span>
    </button>
  );
}
