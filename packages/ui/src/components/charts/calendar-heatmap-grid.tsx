"use client";

import { cn } from "cn";
import { type CSSProperties, memo } from "react";
import {
  type DayBlock,
  type HeatmapDay,
  monthStarts,
  placeInBlock,
} from "../../lib/calendar-heatmap-days.js";
import { type ColorScale, noValueFill } from "../../lib/chart-color-scale.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import { colorOf, round } from "../../lib/chart-utils.js";
import { formatDate, weekdayNames } from "../../lib/date-format.js";

/** What a day can be: a CalendarHeatmapCategory. */
interface DayKind {
  key: string;
  label: string;
  color?: string | undefined;
}

/** What the data-slots of the chart begin with. */
export const slot = "calendar-heatmap";

/** Cells and the gaps between them, in rem. */
export const calendarSizes = {
  weeks: { sm: [0.625, 0.125], md: [0.75, 0.1875], lg: [1, 0.1875] },
  months: { sm: [0.75, 0.125], md: [0.875, 0.125], lg: [1.25, 0.1875] },
} as const;

type View = keyof typeof calendarSizes;

/** The corners of a cell, also of one in the legend. */
const cellClass =
  "rounded-(--glowyx-calendar-heatmap-cell-radius,calc(var(--radius)*0.3)) [print-color-adjust:exact]";
/** Forced colours take the shades away. There a square grows in the cell instead, step by step. */
const stepClass =
  "forced-colors:forced-color-adjust-none forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]! forced-colors:bg-[linear-gradient(CanvasText_0_0)] forced-colors:bg-center forced-colors:bg-no-repeat forced-colors:[background-size:var(--glowyx-calendar-heatmap-step)_var(--glowyx-calendar-heatmap-step)]";
const nothingClass = "bg-muted forced-colors:border forced-colors:border-[GrayText]";
/** A day whose value is missing. */
const missingClass = `${noValueFill} border border-border forced-colors:border-[GrayText]`;

const rem = (value: number) => `${round(value)}rem`;

interface CellsProps {
  days: readonly HeatmapDay[];
  block: DayBlock;
  view: View;
  cell: number;
  gap: number;
  scale: ColorScale;
  categories: readonly DayKind[] | undefined;
}

/** The days of a block. They stay as they are while the cursor moves over them. */
const Cells = memo(function Cells({
  days,
  block: { id, from, count, lead, weeks },
  view,
  cell,
  gap,
  scale,
  categories,
}: CellsProps) {
  const upright = view === "weeks";
  const tracks = (length: number) => `repeat(${length}, ${rem(cell)})`;
  return (
    <div
      data-slot={`${slot}-days`}
      data-block={id}
      className="grid w-max"
      style={{
        gap: rem(gap),
        gridAutoFlow: upright ? "column" : "row",
        gridTemplateColumns: tracks(upright ? weeks : 7),
        gridTemplateRows: tracks(upright ? 7 : weeks),
      }}
    >
      {days.slice(from, from + count).map(({ date, value, category, recorded }, i) => {
        const kind = categories?.findIndex(({ key }) => key === category) ?? -1;
        const look = kind < 0 ? null : seriesStyle(kind, categories?.[kind]?.color);
        const step = categories ? null : scale.stepOf(value);
        const missing = recorded && step === null && !look;
        return (
          <span
            key={date}
            data-slot={`${slot}-day`}
            data-date={date}
            data-missing={missing ? "" : undefined}
            className={cn(
              cellClass,
              look ? look.fill : missing ? missingClass : step === null ? nothingClass : stepClass,
            )}
            style={
              {
                // The first one stands on its weekday, and the others follow it.
                ...(i === 0 ? { [upright ? "gridRowStart" : "gridColumnStart"]: lead + 1 } : {}),
                ...(look ? colorOf(look.color) : {}),
                ...(step === null
                  ? {}
                  : {
                      backgroundColor: scale.colors[step],
                      "--glowyx-calendar-heatmap-step": `${Math.round(((step + 1) / scale.colors.length) * 100)}%`,
                    }),
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
});

/** What lies around a day: the cursor, the picked one, today. */
const outlines = {
  today: "outline-1 outline-foreground",
  picked: "z-1 border-2 border-card outline-2 outline-primary forced-colors:outline-[Highlight]",
  active: "z-1 scroll-m-1 outline-2 outline-foreground",
} as const;

/**
 * A box that scrolls sideways, with room for the outlines. A browser makes it a stop of Tab, so it has a tabindex: the
 * cursor brings its day into view by itself.
 */
const scrolls = "overflow-x-auto p-0.5 outline-none [scrollbar-width:thin] print:overflow-visible";

export interface CalendarHeatmapGridProps extends Omit<CellsProps, "block"> {
  blocks: readonly DayBlock[];
  weekStartsOn: number;
  showDays: "some" | "all" | "none";
  locale: Intl.LocalesArgument;
  /** The places of the days with an outline. -1 for none. */
  marks: Readonly<Record<keyof typeof outlines, number>>;
}

/** The days, their names and what lies around them. It draws only; the figure, the cursor and the tooltip are the chart's. */
export function CalendarHeatmapGrid({
  blocks,
  weekStartsOn,
  showDays,
  locale,
  marks,
  ...cells
}: CalendarHeatmapGridProps) {
  const { days, view, cell, gap } = cells;
  const upright = view === "weeks";
  const names = weekdayNames(locale, upright ? "short" : "narrow", weekStartsOn).map((name, at) =>
    // Monday, Wednesday and Friday, wherever the week begins.
    showDays === "all" || ((at + weekStartsOn) % 7) % 2 === 1 ? name : "",
  );
  const draw = (block: DayBlock) => (
    <div data-slot={`${slot}-block`} className="relative w-max">
      <Cells {...cells} block={block} />
      {(["today", "picked", "active"] as const).map((mark) => {
        const at = marks[mark];
        if (at < block.from || at >= block.from + block.count) return null;
        const { week, weekday } = placeInBlock(block, at);
        const [along, down] = upright ? [week, weekday] : [weekday, week];
        return (
          <span
            key={mark}
            data-slot={`${slot}-${mark}`}
            className={cn("pointer-events-none absolute", cellClass, outlines[mark])}
            style={{
              top: rem(down * (cell + gap)),
              insetInlineStart: rem(along * (cell + gap)),
              width: rem(cell),
              height: rem(cell),
            }}
          />
        );
      })}
    </div>
  );

  if (!upright) {
    return (
      <div
        data-slot={`${slot}-months`}
        tabIndex={-1}
        className={cn("flex flex-wrap gap-2", scrolls)}
      >
        {blocks.map((block) => (
          <div
            key={block.id}
            data-slot={`${slot}-month`}
            className="rounded-lg border border-border p-2"
          >
            <div
              data-slot={`${slot}-month-name`}
              className="mb-1 font-medium leading-4"
              suppressHydrationWarning
            >
              {formatDate(block.id, { locale })}
            </div>
            {showDays === "none" ? null : (
              <div
                data-slot={`${slot}-weekdays`}
                className="mb-1 grid w-max text-center text-[0.625rem] text-muted-foreground leading-3"
                style={{ columnGap: rem(gap), gridTemplateColumns: `repeat(7, ${rem(cell)})` }}
              >
                {names.map((name, at) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a letter is its weekday, and Tuesday and Thursday share one
                  <span key={at} data-slot={`${slot}-weekday`} suppressHydrationWarning>
                    {name}
                  </span>
                ))}
              </div>
            )}
            {draw(block)}
          </div>
        ))}
      </div>
    );
  }

  const [all] = blocks;
  if (!all) return null;
  // Over more than a year January is written as its year, or nobody knows which one it is.
  const isYear = (month: string) => days.length > 372 && month.endsWith("-01");
  const nameOf = (month: string) =>
    formatDate(month, { locale, parts: isYear(month) ? { year: "numeric" } : { month: "short" } });
  const months = monthStarts(days, all, (month) =>
    // A letter takes about 0.45rem, and the names need some air.
    Math.ceil((nameOf(month).length * 0.45 + 0.4) / (cell + gap)),
  );
  return (
    <div data-slot={`${slot}-weeks`} className="flex gap-2">
      {showDays === "none" ? null : (
        <div
          data-slot={`${slot}-weekdays`}
          className="grid shrink-0 content-start ps-0.5 pt-[1.375rem] text-muted-foreground"
          style={{ rowGap: rem(gap), gridTemplateRows: `repeat(7, ${rem(cell)})` }}
        >
          {names.map((name, at) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: a name is its row
              key={at}
              data-slot={`${slot}-weekday`}
              className="flex items-center whitespace-nowrap leading-none"
              suppressHydrationWarning
            >
              {name}
            </span>
          ))}
        </div>
      )}
      <div
        data-slot={`${slot}-scroll`}
        tabIndex={-1}
        // Turned round, so that it begins at its end, with the newest weeks, before any script runs.
        className={cn("flex min-w-0 flex-1 flex-row-reverse", scrolls)}
      >
        <div data-slot={`${slot}-all`} className="me-auto w-max shrink-0">
          <div
            data-slot={`${slot}-month-names`}
            className="mb-1 grid h-4 w-max text-muted-foreground leading-4"
            style={{
              columnGap: rem(gap),
              // The last track holds what a name needs past the last week.
              gridTemplateColumns: `repeat(${all.weeks}, ${rem(cell)}) auto`,
            }}
          >
            {months.map(({ week, month }) => (
              <span
                key={month}
                data-slot={`${slot}-month-name`}
                className={cn("whitespace-nowrap", isYear(month) && "font-medium text-foreground")}
                style={{ gridRow: 1, gridColumn: `${week + 1} / -1` }}
                suppressHydrationWarning
              >
                {nameOf(month)}
              </span>
            ))}
          </div>
          {draw(all)}
        </div>
      </div>
    </div>
  );
}

/** The kinds of day with their colours and patterns. */
export function CalendarHeatmapKinds({
  categories,
  noValueLabel,
}: {
  categories: readonly DayKind[];
  noValueLabel: string | null;
}) {
  const kinds = categories.map(({ key, label, color }, i) => {
    const look = seriesStyle(i, color);
    return { key, label, fill: look.fill, style: colorOf(look.color) };
  });
  if (noValueLabel !== null) {
    kinds.push({ key: "\u0000", label: noValueLabel, fill: missingClass, style: {} });
  }
  return (
    <ul
      // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
      role="list"
      data-slot={`${slot}-legend`}
      className="flex min-w-0 list-none flex-wrap gap-x-4 gap-y-2 text-muted-foreground"
    >
      {kinds.map(({ key, label, fill, style }) => (
        <li key={key} data-slot={`${slot}-category`} className="flex min-w-0 items-center gap-1.5">
          <span
            aria-hidden="true"
            data-slot={`${slot}-swatch`}
            className={cn("size-3 shrink-0", cellClass, fill)}
            style={style}
          />
          <span data-slot={`${slot}-category-label`} className="wrap-anywhere min-w-0">
            {label}
          </span>
        </li>
      ))}
    </ul>
  );
}
