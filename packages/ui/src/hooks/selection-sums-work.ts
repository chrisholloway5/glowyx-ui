"use client";

import { useEffect, useMemo, useState } from "react";
import { type AggregateName, aggregates } from "../lib/table-totals.js";

/** What can be worked out of many values. */
export type SelectionSum = Exclude<AggregateName, "median">;

/** The figures of some values. */
export interface SelectionFigures extends Readonly<Record<SelectionSum, number | null>> {
  /** How many values there are, the empty ones too. */
  size: number;
  /** How many hold something that is no number. */
  others: number;
}

/** Many values, or a way to read them one by one without making a list of them first. */
export interface ValueSource {
  size: number;
  at: (place: number) => unknown;
}

/** So many are read in one go. */
const PIECE = 4000;
/** What a piece of work may take before the page has its turn, in milliseconds. */
const SLICE = 8;
const nothing = { sum: null, average: null, min: null, max: null, count: 0, distinct: 0 };

/** Works out the figures piece by piece. Call it until it gives them. */
function begin({ size, at }: ValueSource): () => SelectionFigures | undefined {
  let place = 0;
  let count = 0;
  let numbers = 0;
  const sums: number[] = [];
  const ends: { min: number[]; max: number[] } = { min: [], max: [] };
  const seen = new Set<unknown>();
  return () => {
    const piece: unknown[] = [];
    for (const end = Math.min(size, place + PIECE); place < end; place++) piece.push(at(place));
    const there = piece.filter((value) => aggregates.count([value]).value);
    count += there.length;
    for (const value of there) {
      // Two dates of the same moment are one.
      seen.add(value instanceof Date ? `date ${value.getTime()}` : value);
    }
    const { value: sum, skipped } = aggregates.sum(there);
    if (sum !== null) {
      numbers += there.length - skipped;
      sums.push(sum);
      ends.min.push(aggregates.min(there).value as number);
      ends.max.push(aggregates.max(there).value as number);
    }
    if (place < size) return undefined;
    // The sum of the pieces' sums has as many decimals as they have, and no more.
    const whole = aggregates.sum(sums).value;
    return {
      ...nothing,
      size,
      count,
      others: count - numbers,
      distinct: seen.size,
      ...(whole !== null && {
        sum: whole,
        average: Number((whole / numbers).toPrecision(15)),
        min: aggregates.min(ends.min).value,
        max: aggregates.max(ends.max).value,
      }),
    };
  };
}

/**
 * The figures of many values. A few are there at once. A hundred thousand are read in pieces, between which the page
 * answers, and `undefined` comes back until they are done. Keep `source` the same while its values are.
 */
export function useSelectionFigures(source: ValueSource): SelectionFigures | undefined {
  const [done, setDone] = useState<{ source: ValueSource; figures: SelectionFigures }>();
  // In the same draw, so that nothing flickers while a small block grows.
  const now = useMemo(() => (source.size > PIECE ? undefined : begin(source)()), [source]);
  useEffect(() => {
    if (source.size <= PIECE) return;
    const work = begin(source);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const go = () => {
      const until = performance.now() + SLICE;
      let figures = work();
      while (!figures && performance.now() < until) figures = work();
      if (figures) setDone({ source, figures });
      else timer = setTimeout(go);
    };
    // A moment later: somebody who still drags wants the next ones.
    timer = setTimeout(go, 100);
    return () => clearTimeout(timer);
  }, [source]);
  return now ?? (done?.source === source ? done.figures : undefined);
}
