"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

/**
 * The stretch of the index axis a chart shows, in the axis's own units: row numbers for labels,
 * milliseconds for time, the number itself for numbers. `null` is everything.
 */
export type ChartRange = readonly [from: number, to: number] | null;

export interface UseChartRangeOptions {
  /** The first and the last place of the data on the index axis. The same place twice, as without data, has no range. */
  full: readonly [from: number, to: number];
  /** The range, when the caller holds it. It then changes only through this prop. */
  range?: ChartRange | undefined;
  /** The range to begin with. Default `null`. */
  defaultRange?: ChartRange | undefined;
  /** The range that is wanted: by the reader, or because the data moved on or went away. */
  onRangeChange?: ((range: ChartRange) => void) | undefined;
  /**
   * The shortest range. Default 2, which is three rows of an axis that counts rows. For time and numbers
   * pass `spanOfRows` of the rows' places.
   */
  minSpan?: number | undefined;
  /** The range in words, such as "9 Dec to 14 Dec, 6 of 30", for `announcement`. */
  textOf?: ((range: ChartRange) => string) | undefined;
}

export interface ChartRangeState {
  /** In order, inside the data and never shorter than `minSpan`. The same array until one of its ends moves. */
  range: ChartRange;
  isFull: boolean;
  /**
   * Shows this stretch, cut to the data. An end that is dragged too near the other stops there. To move
   * both ends use `move` or `pan`, which don't squeeze them at an edge.
   */
  set(range: ChartRange): void;
  /** Shows a stretch `factor` times shorter (below 1: longer). The value `at` keeps its place, by default the middle. */
  zoom(factor: number, at?: number): void;
  /**
   * Moves the range so that it begins here, for a window that is dragged: past an edge it waits there until
   * the pointer is back, which steps of `pan` wouldn't.
   */
  move(from: number): void;
  /** Moves the range by this share of its own length: 1 is one screen on, -0.1 a tenth back. */
  pan(share: number): void;
  reset(): void;
  /**
   * For a polite live region: `textOf` the range once it has rested for half a second after `set`, `zoom`,
   * `move`, `pan` or `reset`. Empty before, and unchanged when only the data moves the range.
   */
  announcement: string;
}

type Span = readonly [from: number, to: number];

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

/** How long a range rests before it is said. */
const REST = 500;

const isStretch = ([lo, hi]: Span) => hi > lo && Number.isFinite(hi - lo);

/**
 * What sums of these places may miss by. Not a share of the data's length: a billionth of a year is 30 ms,
 * and rows can be nearer than that.
 */
const noise = ([lo, hi]: Span) => Math.max(Math.abs(lo), Math.abs(hi)) * 8e-15;

const shortest = ([lo, hi]: Span, minSpan: number) =>
  // Without a shortest span there is still a limit, or zooming in would end at no length at all.
  Math.min(hi - lo, minSpan > 0 ? minSpan : (hi - lo) * 1e-6);

/** `span` from `from` on, moved into the data, or `null` when that is all of it. */
function place(from: number, span: number, [lo, hi]: Span): ChartRange {
  const near = noise([lo, hi]);
  if (span >= hi - lo - near) return null;
  if (from <= lo) return [lo, lo + span];
  // The edge itself, not a sum that may miss it by a rounding: a range follows new rows only from the edge.
  return from + span >= hi - near ? [hi - span, hi] : [from, from + span];
}

function meets(range: Span, [lo, hi]: Span): boolean {
  return Math.max(range[0], range[1]) >= lo && Math.min(range[0], range[1]) <= hi;
}

/** The part of `range` that the data has, in order and not too short. */
function fit(range: ChartRange, full: Span, minSpan: number): ChartRange {
  if (!range || !isStretch(full) || !meets(range, full)) return null;
  const from = Math.max(Math.min(range[0], range[1]), full[0]);
  const to = Math.min(Math.max(range[0], range[1]), full[1]);
  const least = shortest(full, minSpan);
  // Not the bare comparison: a range of just this length would be made again at every render.
  if (to - from >= least - noise(full)) return place(from, to - from, full);
  return place(from + (to - from - least) / 2, least, full);
}

/** The same but for float noise. */
function same(a: ChartRange, b: ChartRange, full: Span): boolean {
  if (!a || !b) return a === b;
  const near = noise(full);
  return Math.abs(a[0] - b[0]) <= near && Math.abs(a[1] - b[1]) <= near;
}

/** What becomes of a range when the data goes from `before` to `full`, or `undefined` when it stays. */
function follow(
  range: ChartRange,
  before: Span,
  full: Span,
  minSpan: number,
): ChartRange | undefined {
  if (!range) return undefined;
  const shown = fit(range, before, minSpan);
  // One that reaches beyond the old rows was given together with the new ones, or waits for rows that were
  // taken out: it says itself where it wants to be.
  const beyond = Math.max(range[0], range[1]) > before[1] + noise(before);
  if (shown?.[1] === before[1] && !beyond && full[1] > before[1] && meets(before, full)) {
    return place(full[1] - (shown[1] - shown[0]), shown[1] - shown[0], full);
  }
  return meets(range, full) ? undefined : null;
}

/**
 * The shortest stretch that `count` neighbouring rows take: the `minSpan` of a time or number axis.
 * `places` are in ascending order; rows on the same place count once, missing places not at all. With
 * fewer rows than `count` it is `Infinity`: then there is nothing to zoom into.
 */
export function spanOfRows(places: readonly (number | null)[], count = 3): number {
  const own: number[] = [];
  let least = Number.POSITIVE_INFINITY;
  for (const at of places) {
    if (at === null || !Number.isFinite(at) || at === own[own.length - 1]) continue;
    own.push(at);
    const first = own[own.length - count];
    if (first !== undefined) least = Math.min(least, at - first);
  }
  return least;
}

/**
 * Keeps the stretch of the index axis that a chart, its brush, its zoom and its buttons share. A range at
 * the latest edge moves on when rows are added there; any other stays where the reader put it. When new
 * data no longer meets the range, everything is shown. While there is no data the range waits.
 */
export function useChartRange({
  full,
  range: given,
  defaultRange = null,
  onRangeChange,
  minSpan = 2,
  textOf,
}: UseChartRangeOptions): ChartRangeState {
  const controlled = given !== undefined;
  const [held, setHeld] = useState<ChartRange>(defaultRange);
  /** The data that the range was last held against. */
  const [seen, setSeen] = useState<Span>(full);
  const [moved, setMoved] = useState<{ range: ChartRange } | null>(null);
  /** How often the reader has asked for a range. */
  const [asked, setAsked] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  const raw = controlled ? given : held;
  // During render, so that no frame shows the new data with the old range.
  if (isStretch(full) && (full[0] !== seen[0] || full[1] !== seen[1])) {
    setSeen(full);
    const next = follow(raw, seen, full, minSpan);
    if (next !== undefined) {
      if (!controlled) setHeld(next);
      setMoved({ range: next });
    }
  }

  const shown = fit(raw, full, minSpan);
  const from = shown?.[0];
  const to = shown?.[1];
  const range = useMemo<ChartRange>(
    () => (from === undefined || to === undefined ? null : [from, to]),
    [from, to],
  );

  const latest = useRef({ raw, range, full, minSpan, controlled, onRangeChange, textOf });
  useBrowserLayoutEffect(() => {
    latest.current = { raw, range, full, minSpan, controlled, onRangeChange, textOf };
  });

  const told = useRef<typeof moved>(null);
  useEffect(() => {
    if (moved === told.current) return;
    told.current = moved;
    if (moved) latest.current.onRangeChange?.(moved.range);
  }, [moved]);

  useEffect(() => {
    if (asked === 0) return;
    const timer = setTimeout(() => {
      const now = latest.current;
      setAnnouncement(now.textOf?.(now.range) ?? "");
    }, REST);
    return () => clearTimeout(timer);
  }, [asked]);

  // The same functions for good: they go into a context, and into listeners that a component adds once.
  const actions = useMemo(() => {
    const ask = (next: ChartRange) => {
      const now = latest.current;
      // A range that waits for its data isn't shown, but a reset still has to clear it.
      if (same(next, now.range, now.full) && (next || !now.raw)) return;
      // Two steps can come before React renders, and the second goes on from the first. The render that
      // `asked` brings puts a range that the caller refused back.
      now.raw = next;
      now.range = next;
      if (!now.controlled) setHeld(next);
      setAsked((count) => count + 1);
      now.onRangeChange?.(next);
    };
    const move = (from: number) => {
      const { range, full } = latest.current;
      if (range && !Number.isNaN(from)) ask(place(from, range[1] - range[0], full));
    };
    return {
      set(next: ChartRange) {
        const { range, full, minSpan } = latest.current;
        if (!next) return ask(null);
        if (!isStretch(full) || Number.isNaN(next[0]) || Number.isNaN(next[1])) return;
        const least = shortest(full, minSpan);
        const [start, end] = range ?? full;
        let [from, to] = next;
        // One end is where it was, so the other is being dragged, and has come too near or gone past.
        if (to - from < least) {
          if (to === end && from !== start) from = to - least;
          else if (from === start) to = from + least;
        }
        ask(fit([from, to], full, minSpan));
      },
      zoom(factor: number, at?: number) {
        const { range, full, minSpan } = latest.current;
        if (!isStretch(full) || !(factor > 0) || !Number.isFinite(factor)) return;
        const [start, end] = range ?? full;
        const span = end - start;
        const next = Math.max(span / factor, shortest(full, minSpan));
        const middle = start + span / 2;
        const still = Math.min(end, Math.max(start, Number.isFinite(at) ? (at as number) : middle));
        ask(place(still - ((still - start) / span) * next, next, full));
      },
      move,
      pan(share: number) {
        const { range } = latest.current;
        if (range) move(range[0] + share * (range[1] - range[0]));
      },
      reset: () => ask(null),
    };
  }, []);

  return { range, isFull: range === null, ...actions, announcement };
}
