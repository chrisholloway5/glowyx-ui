"use client";

import { type RefObject, useCallback, useState } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

/** Where a tooltip stands: in percent of the plot, and how many pixels it keeps from there. */
export interface ActivePlace {
  x: number;
  y: number;
  clear: number;
}

/**
 * Where the active mark is in its plot, for a ChartTooltip, in a chart whose marks CSS alone places: only the browser knows
 * it then. `slot` is the data-slot of what is drawn at the active mark, and `at` is the mark's place in the row of marks. Null
 * while no mark is active.
 */
export function useActivePlace(
  plotRef: RefObject<HTMLElement | null>,
  slot: string,
  at: number | null,
): ActivePlace | null {
  const [place, setPlace] = useState<ActivePlace | null>(null);

  const isActive = at !== null;

  const measure = useCallback(() => {
    const plot = plotRef.current;
    if (!plot) return;
    const mark = plot.querySelector(`[data-slot="${slot}"]`)?.getBoundingClientRect();
    const box = plot.getBoundingClientRect();
    const next =
      mark && box.width > 0 && box.height > 0
        ? {
            x: Math.min(
              100,
              Math.max(0, ((mark.left + mark.width / 2 - box.left) / box.width) * 100),
            ),
            y: ((mark.top + mark.height / 2 - box.top) / box.height) * 100,
            // Past a large mark the tooltip would be nowhere near the pointer.
            clear: Math.min(28, mark.height / 2 + 6),
          }
        : { x: 50, y: 50, clear: 12 };
    setPlace((now) =>
      now && now.x === next.x && now.y === next.y && now.clear === next.clear ? now : next,
    );
  }, [plotRef, slot]);

  // After every render, for new data moves a mark that stays the same one. Before the browser paints, or the tooltip would
  // stand at the last place for a moment.
  useIsomorphicLayoutEffect(() => {
    if (isActive) measure();
  });

  useIsomorphicLayoutEffect(() => {
    const plot = plotRef.current;
    if (!isActive || !plot) return;
    // Marks may scroll inside the plot, after a key too. A scroll doesn't bubble, so it is caught on its way down.
    plot.addEventListener("scroll", measure, true);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(plot);
    return () => {
      plot.removeEventListener("scroll", measure, true);
      observer?.disconnect();
    };
  }, [plotRef, isActive, measure]);

  return isActive ? place : null;
}
