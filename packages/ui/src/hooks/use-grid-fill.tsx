"use client";

import { type ReactNode, useState } from "react";
import type { DataGridHandle } from "../lib/data-grid-store.js";
import { type BlockArea, fillBlock, markedArea, rangeOf } from "../lib/grid-block.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface GridFillOptions<Row> {
  grid: () => DataGridHandle<Row> | null;
  /** Says how many cells were filled and how many were left out. */
  tell: (count: number, skipped: number) => void;
}

export interface GridFill {
  /** Fills the marked cells from their first row or column, or the one cell from the one before it. */
  fill: (direction: "down" | "end") => void;
  /** Stands in the last marked cell: dragged, it fills what it is dragged over. */
  corner: ReactNode;
}

/** The smallest area with both in it. */
function around(a: BlockArea, b: BlockArea): BlockArea {
  const [top, left] = [Math.min(a.top, b.top), Math.min(a.left, b.left)];
  return {
    top,
    left,
    high: Math.max(a.top + a.high, b.top + b.high) - top,
    wide: Math.max(a.left + a.wide, b.left + b.wide) - left,
  };
}

/** Filling cells from those beside them, with a key or by dragging the corner of what is marked. */
export function useGridFill<Row>(options: GridFillOptions<Row>): GridFill {
  const run = (from: BlockArea, to: BlockArea, isRun: boolean) => {
    const grid = options.grid();
    if (!grid) return;
    const { changes, skipped } = grid.change(fillBlock(grid, from, to, isRun), "fill");
    grid.select(rangeOf(grid, to));
    options.tell(changes.length, skipped);
  };
  const fill = useStableCallback((direction: "down" | "end") => {
    const grid = options.grid();
    const area = grid && markedArea(grid.getState());
    if (!area) return;
    const [start, size] =
      direction === "down" ? (["top", "high"] as const) : (["left", "wide"] as const);
    // One cell takes the value of the one before it.
    const to = area[size] > 1 ? area : { ...area, [start]: area[start] - 1, [size]: 2 };
    if (to[start] >= 0) run({ ...to, [size]: 1 }, to, false);
  });

  /** The grid's own drag makes the marked block larger. What was marked before runs on into the rest of it. */
  const begin = useStableCallback((page: Document) => {
    const grid = options.grid();
    const from = grid && markedArea(grid.getState());
    if (!from) return;
    const stop = () => {
      page.removeEventListener("pointerup", end);
      page.removeEventListener("pointercancel", stop);
    };
    const end = () => {
      stop();
      // When the grid has drawn where the pointer was let go.
      setTimeout(() => {
        const { range } = grid.getState();
        const over = markedArea(grid.getState());
        // Escape has taken the marking away.
        if (!range || !over) return;
        const to = around(from, over);
        if (to.high > from.high || to.wide > from.wide) run(from, to, true);
      });
    };
    page.addEventListener("pointerup", end);
    page.addEventListener("pointercancel", stop);
  });
  // Always the same one, or every draw would draw the cell it stands in.
  const [corner] = useState(() => (
    <span
      aria-hidden="true"
      data-slot="data-grid-fill"
      onPointerDown={(event) => {
        if (event.button === 0) begin(event.currentTarget.ownerDocument);
      }}
      className="absolute -end-2 -bottom-2 z-2 grid size-4 cursor-crosshair touch-none place-items-center before:size-2 before:border before:border-background before:bg-primary before:content-[''] pointer-coarse:hidden forced-colors:before:bg-[Highlight]"
    />
  ));
  return { fill, corner };
}
