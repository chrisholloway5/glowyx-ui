"use client";

import { cn } from "cn";
import { type ReactNode, useState } from "react";
import { useMediaQuery } from "../../hooks/use-media-query.js";
import type { DatePresetOption } from "../../lib/date-periods.js";
import { addMonths, type DateRange, monthOf, type PlainMonth } from "../../lib/date-utils.js";
import { DatePresets, type DatePresetsProps } from "./date-presets.js";

/** The panel that Date Range Picker and Period Picker have in common. */

/** The first of `count` months: the range's own first one, or the last ones where it is longer. */
function firstMonthFor(range: DateRange | null, count: number): PlainMonth | undefined {
  const end = range?.end ?? range?.start;
  if (!end) return undefined;
  const start = monthOf((range?.start ?? end).slice(0, 10));
  const earliest = addMonths(monthOf(end.slice(0, 10)), 1 - count);
  if (start > earliest) return start;
  return earliest;
}

/** How many months there is room for, `most` at most, and which. `show` leads the calendar to a range. */
export function useRangeView(range: DateRange | null, hasPresets: boolean, most: 1 | 2 = 2) {
  const isWide = useMediaQuery(hasPresets ? "(min-width: 48rem)" : "(min-width: 40rem)");
  const months = isWide ? most : 1;
  const [view, setView] = useState({ turn: 0, range });
  return {
    isWide,
    months,
    /** A calendar that has moved on by itself begins anew with another key. */
    turn: view.turn,
    defaultMonth: firstMonthFor(view.range, months),
    show: (range: DateRange) => setView(({ turn }) => ({ turn: turn + 1, range })),
  };
}

export type PresetsChoice = boolean | readonly DatePresetOption[];

interface RangePanelProps
  extends Pick<
    DatePresetsProps,
    "preset" | "custom" | "completeDays" | "fiscalYearStart" | "customLabel"
  > {
  /** `true` for all of `dateRangePresets`. */
  presets: PresetsChoice;
  isWide: boolean;
  /** Stands at the end, or below where there is no room. */
  aside?: ReactNode | undefined;
  children: ReactNode;
}

/** Ready periods at the start, or as chips above where there is no room, and the calendar. */
export function RangePanel({ presets, isWide, children, aside, ...presetsProps }: RangePanelProps) {
  return (
    // Its lines go to the edges of the popup.
    <div data-slot="date-range-panel" className={cn("-m-2 flex", !isWide && "flex-col")}>
      {presets && (
        <div
          data-slot="date-range-panel-presets"
          className={
            isWide
              ? "w-42 shrink-0 border-border border-e p-2"
              : // No wider than the calendar: the chips scroll.
                "w-0 min-w-full border-border border-b p-2"
          }
        >
          <DatePresets
            {...presetsProps}
            presets={presets === true ? undefined : presets}
            orientation={isWide ? "vertical" : "horizontal"}
          />
        </div>
      )}
      <div data-slot="date-range-panel-main" className="flex min-w-0 flex-1 flex-col gap-2 p-2">
        {children}
      </div>
      {aside && (
        <div
          data-slot="date-range-panel-aside"
          className={cn("border-border p-4", isWide ? "w-64 shrink-0 border-s" : "border-t")}
        >
          {aside}
        </div>
      )}
    </div>
  );
}

/** The row below, on the muted fill. On a low screen the rest scrolls, and Apply stays in reach. */
export const panelFooterClasses = [
  "-mx-2 -mb-2 sticky -bottom-2 z-10",
  "flex flex-wrap items-center gap-2 border-border border-t bg-muted px-3 py-2",
].join(" ");
