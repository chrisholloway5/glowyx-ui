import { type RefObject, useMemo, useState } from "react";
import { findText, type TextRange } from "./find-text.js";
import type { LogEntry } from "./log-viewer-data.js";
import { lineText } from "./log-viewer-line.js";

/*
 * The search of a Log Viewer: the hits of a query in the lines shown, and the one the reader stands on.
 */

export interface LogHit {
  id: string;
  /** The line's place among those shown, and the hit's place in the line. */
  row: number;
  n: number;
}

const none: readonly TextRange[] = [];

/** The hits of a query. Each line is gone through once for it, however many come after. */
export function useHits(shown: readonly LogEntry[], query: string) {
  const search = useMemo(() => {
    const known = new WeakMap<LogEntry, readonly TextRange[]>();
    return (entry: LogEntry): readonly TextRange[] => {
      if (!query) return none;
      let ranges = known.get(entry);
      if (!ranges) {
        ranges = findText(lineText(entry).plain, query, { terms: "phrase", limit: 100 });
        // The same for all without one, so that they aren't drawn again.
        if (ranges.length === 0) ranges = none;
        known.set(entry, ranges);
      }
      return ranges;
    };
  }, [query]);
  const hits = useMemo(() => {
    const all: LogHit[] = [];
    shown.forEach((entry, row) => {
      for (const n of search(entry).keys()) all.push({ id: entry.id, row, n });
    });
    return all;
  }, [shown, search]);
  const [stood, setStood] = useState<{ id: string; n: number; query: string }>();
  // By its line, which may have moved, and by its words, which may have changed.
  const current =
    stood?.query === query ? hits.findIndex((hit) => hit.id === stood.id && hit.n === stood.n) : -1;
  return {
    hits,
    current,
    rangesOf: search,
    standOn: ({ id, n }: LogHit) => setStood({ id, n, query }),
  };
}

/** The first and the last of the drawn rows that the reader sees, by their place among the drawn ones. */
function inView(box: HTMLElement): [number, number] {
  const { top, bottom } = box.getBoundingClientRect();
  const rows = [...(box.firstElementChild?.children ?? [])].map((row) =>
    row.getBoundingClientRect(),
  );
  const first = rows.findIndex((row) => row.bottom > top);
  let last = rows.length - 1;
  while (last > first && (rows[last] as DOMRect).top >= bottom) last -= 1;
  return [first, last];
}

/** The next hit, or the one before. Standing on none, it begins with what the reader sees. */
export function nextHit(
  hits: readonly LogHit[],
  current: number,
  by: 1 | -1,
  box: HTMLElement,
  items: readonly { index: number }[],
): number {
  if (current >= 0) return (current + by + hits.length) % hits.length;
  const [first, last] = inView(box);
  if (by > 0) {
    const row = items[first]?.index ?? 0;
    return Math.max(
      0,
      hits.findIndex((hit) => hit.row >= row),
    );
  }
  const row = items[last]?.index ?? 0;
  const above = hits.filter((hit) => hit.row <= row).length;
  return (above || hits.length) - 1;
}

/** The line round a hit, short enough to be said. */
export function aroundHit(plain: string, { start }: TextRange): string {
  const from = Math.max(plain.lastIndexOf("\n", start) + 1, start - 100);
  return plain.slice(from, from + 200).split("\n", 1)[0] ?? "";
}

/** Brings the hit into view once its line is drawn: it may stand far along a line, or deep in a trace. */
export function reveal(box: RefObject<HTMLElement | null>): void {
  let frames = 4;
  const look = () => {
    const mark = box.current?.querySelector("mark[data-current]");
    // jsdom has no scrollIntoView.
    mark?.scrollIntoView?.({ block: "nearest", inline: "nearest", behavior: "instant" });
    frames -= 1;
    if (frames > 0) requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
