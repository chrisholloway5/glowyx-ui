"use client";

import { type ReactNode, useEffect, useRef } from "react";
import type { DataGridState, GridPlace, GridRange } from "../lib/data-grid-store.js";
import { useAnnounce } from "./use-announce.js";
import type { CellPosition } from "./use-grid-cells.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface GridNewsOptions<Row>
  extends Pick<DataGridState<Row>, "rows" | "columns" | "active" | "range"> {
  getRowId: (row: Row) => string;
  onActiveChange: ((place: GridPlace | null) => void) | undefined;
  onRangeChange: ((range: GridRange | null) => void) | undefined;
  /** What is said of a marked block. */
  marked: (rows: number, columns: number) => string;
}

export interface GridNews {
  /** Says a sentence to screen readers. */
  say: (message: string) => void;
  /** The next block isn't said: whoever marks it has words of their own for it. */
  hush: () => void;
  region: ReactNode;
}

/** Tells the app where somebody is and what is marked, by ids, and says how much is marked once that rests. */
export function useGridNews<Row>(options: GridNewsOptions<Row>): GridNews {
  const { rows, columns, active, range, getRowId } = options;
  const { announce, region } = useAnnounce();
  const held = useRef({
    told: null as { active: string; range: string } | null,
    isQuiet: false,
    /** Whether the last sentence was how much is marked. */
    isOfRange: false,
  });
  const nameOf = (cell: CellPosition | undefined | null): GridPlace | null => {
    const row = rows[cell?.row ?? -1];
    const column = columns[cell?.column ?? -1];
    return row === undefined || !column ? null : { id: getRowId(row), column: column.id };
  };
  const tell = useStableCallback(() => {
    const now = nameOf(active);
    const [from, to] = [nameOf(range?.start), nameOf(range?.end)];
    const block = from && to && { from, to };
    const next = { active: JSON.stringify(now), range: JSON.stringify(block) };
    const { told, isQuiet, isOfRange } = held.current;
    held.current.told = next;
    // What the grid begins with is no news.
    if (!told) return;
    if (told.active !== next.active) options.onActiveChange?.(now);
    if (told.range === next.range) return;
    options.onRangeChange?.(block);
    const [high, wide] = range
      ? [range.end.row - range.start.row + 1, range.end.column - range.start.column + 1]
      : [0, 0];
    held.current.isQuiet = false;
    held.current.isOfRange = !isQuiet && high * wide > 1;
    if (held.current.isOfRange) announce(options.marked(high, wide));
    // The last block is no more, and nobody has heard of it yet.
    else if (isOfRange) announce("");
  });
  useEffect(tell);
  return {
    say: useStableCallback((message: string) => {
      held.current.isOfRange = false;
      announce(message);
    }),
    hush: useStableCallback(() => {
      held.current.isQuiet = true;
    }),
    region,
  };
}
