"use client";

import { type RefObject, useState } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

/** Where a tooltip stands: in percent of the plot, and how many pixels it keeps from there. */
export interface HeatmapPlace {
  x: number;
  y: number;
  clear: number;
}

/**
 * Where the active cell is in its plot, for a ChartTooltip. Only the browser knows it: the cells share the width that the
 * names leave, and scroll. `slot` is the data-slot of the cell's outline, and `at` changes with the cell. Null while no
 * cell is active.
 */
export function useHeatmapPlace(
  plotRef: RefObject<HTMLElement | null>,
  slot: string,
  at: number | null,
): HeatmapPlace | null {
  const [place, setPlace] = useState<HeatmapPlace | null>(null);

  // Before the browser paints, or the tooltip would stand at the last cell for a moment.
  useIsomorphicLayoutEffect(() => {
    const plot = plotRef.current;
    if (at === null || !plot) return;
    const measure = () => {
      const outline = plot.querySelector(`[data-slot="${slot}"]`);
      const box = plot.getBoundingClientRect();
      const cell = outline?.getBoundingClientRect();
      const next =
        cell && box.width > 0 && box.height > 0
          ? {
              x: Math.min(
                100,
                Math.max(0, ((cell.left + cell.width / 2 - box.left) / box.width) * 100),
              ),
              y: ((cell.top + cell.height / 2 - box.top) / box.height) * 100,
              clear: cell.height / 2 + 6,
            }
          : { x: 50, y: 50, clear: 12 };
      setPlace((now) =>
        now && now.x === next.x && now.y === next.y && now.clear === next.clear ? now : next,
      );
    };
    measure();
    // The cells scroll inside the plot, after a key too. A scroll doesn't bubble, so it is caught on its way down.
    plot.addEventListener("scroll", measure, true);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(plot);
    return () => {
      plot.removeEventListener("scroll", measure, true);
      observer?.disconnect();
    };
  }, [plotRef, slot, at]);

  return at === null ? null : place;
}
