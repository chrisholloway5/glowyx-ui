"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, useCallback, useEffect, useMemo, useRef } from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { type ChartCursor, useChartCursor } from "../../hooks/use-chart-cursor.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useHeatmapPlace } from "../../hooks/use-heatmap-place.js";
import type { PartProps } from "../../hooks/use-part.js";
import {
  dayBlocks,
  dayInBlock,
  dayStep,
  type HeatmapDay,
  readDays,
  sumDays,
} from "../../lib/calendar-heatmap-days.js";
import { type ColorScaleOptions, colorSteps } from "../../lib/chart-color-scale.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { colorOf } from "../../lib/chart-utils.js";
import { formatDate } from "../../lib/date-format.js";
import { type Weekday, weekStartOf } from "../../lib/date-utils.js";
import { type ValueLabel, valueWriter } from "../../lib/heatmap-values.js";
import {
  CalendarHeatmapGrid,
  type CalendarHeatmapGridProps,
  calendarSizes,
  cellClass,
  missingClass,
  slot,
} from "./calendar-heatmap-grid.js";
import { ChartFigure, ChartFigurePlot, type ChartFigureProps } from "./chart-figure.js";
import { ChartScaleLegend, type ChartScaleLegendProps } from "./chart-scale-legend.js";
import { ChartTooltip } from "./chart-tooltip.js";
import { MarkAction } from "./mark-action.js";

/** What is known of a day. */
export interface CalendarHeatmapDay {
  /** Such as "2026-03-29". A day without a time, so that it is the same one everywhere. */
  date: string;
  /** Null for a value that is missing, which isn't 0. */
  value?: number | null | undefined;
  /** The key of a category, for days that hold a kind and not a number. */
  category?: string | null | undefined;
}

/** What a day can be, for days that hold no number. */
export interface CalendarHeatmapCategory {
  /** What stands in the data. */
  key: string;
  label: string;
  /** Any CSS colour. Default the chart colours, in order. Each has a pattern of its own beside it. */
  color?: string | undefined;
}

export interface CalendarHeatmapOwnProps extends Omit<ChartFigureProps, "animate"> {
  /** The days, in any order. Two rows of one day are added up. */
  data: readonly CalendarHeatmapDay[];
  /** The first day to draw. Default the first of the data. */
  from?: string | undefined;
  /** The last day to draw. Default the last of the data. */
  to?: string | undefined;
  /** The weeks side by side, or a small calendar for each month. Default "weeks". */
  view?: "weeks" | "months" | undefined;
  /** The first day of a week, 0 (Sunday) to 6. Default the locale's. */
  weekStartsOn?: Weekday | undefined;
  /** How values turn into steps of colour. Default five equal steps from little to much. */
  scale?: ColorScaleOptions | undefined;
  /** What a day can be. The rows then have a `category` in place of a `value`. */
  categories?: readonly CalendarHeatmapCategory[] | undefined;
  /** What a value is, with a place for {value}: "{value} km", or `{ one, other }` with the plural forms. */
  valueLabel?: ValueLabel | undefined;
  /** Which days of the week are named. Default "some" beside weeks, and "all" in months. */
  showDays?: "some" | "all" | "none" | undefined;
  /** A day to mark as today. */
  today?: string | undefined;
  /** Default "Today". */
  todayLabel?: string | undefined;
  /** Writes the sum of all days above. Default false. */
  showTotal?: boolean | undefined;
  /** Whether the steps, or the categories, are explained below. Default true. */
  legend?: boolean | undefined;
  /** What stands at the ends of the steps. Default "Less" and "More". */
  legendWords?: readonly [string, string] | undefined;
  /** What a screen reader says of a step in the legend. Default "0 to 40", and "80 and over" for one without an end. */
  rangeLabel?: ChartScaleLegendProps["rangeLabel"] | undefined;
  /** What a row of the table for screen readers is. Default "months", with their sums and best days. */
  table?: "months" | "days" | undefined;
  /** Default "Total". */
  totalLabel?: string | undefined;
  /** Header of the best days in the table. Default "Highest day". */
  highestLabel?: string | undefined;
  /** Stands for a day that the data doesn't have. Default "Nothing". */
  nothingLabel?: string | undefined;
  /**
   * The summary for screen readers, with places for {total}, {highest} and {highestAt}. Default "Total: {total}. Highest:
   * {highest} on {highestAt}."
   */
  extremesLabel?: string | undefined;
  /** The picked day, such as "2026-03-29". With it or `onValueChange` days can be picked. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** Called with the picked day, and with null when it is pressed again. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The button below. Default "Select {day}" and "Deselect {day}". */
  actionText?: ((day: string, picked: boolean) => string) | undefined;
  /** What stands there before a day was pointed at. Default "Point at a day to select it". */
  hintLabel?: string | undefined;
}

export type CalendarHeatmapProps = CalendarHeatmapOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

interface PlotProps
  extends Omit<CalendarHeatmapGridProps, "marks" | "gap" | "cell">,
    Pick<CalendarHeatmapOwnProps, "today"> {
  label: string;
  /** The picked day. */
  picked: string | null;
  /** Left out where days can't be picked. */
  onPick: ((value: string | null) => void) | undefined;
  /** Where the cursor keeps its day while the data is away. */
  keep: { current: string | null };
  actionText: (day: string, picked: boolean) => string;
  hintLabel: string;
  todayLabel: string;
  size: "sm" | "md" | "lg";
  textOf: (day: number) => string;
  /** Lets the chart around it point at a day. */
  connect: (cursor: Pick<ChartCursor, "show" | "hide">) => void;
}

/** The days with their cursor: apart from the figure, whose table would otherwise render at every step. */
function CalendarPlot({
  label,
  size,
  today,
  todayLabel,
  picked,
  onPick,
  keep,
  actionText,
  hintLabel,
  textOf,
  connect,
  ...grid
}: PlotProps) {
  const { days, blocks, view, locale, categories, scale } = grid;
  const [cell, gap] = calendarSizes[view][size];
  const dates = useMemo(() => days.map(({ date }) => date), [days]);
  const nameOf = (day: number) => formatDate(dates[day] as string, { locale, dateStyle: "full" });
  const isToday = (day: number) => dates[day] === today;

  const pickedAt = picked === null ? -1 : dates.indexOf(picked);
  const pick = (day: number) => onPick?.(day === pickedAt ? null : (dates[day] as string));

  const plotRef = useRef<HTMLDivElement>(null);
  const isMirrored = () =>
    plotRef.current !== null && getComputedStyle(plotRef.current).direction === "rtl";
  const cursor = useChartCursor({
    items: dates,
    plotRef,
    start: pickedAt,
    locate: ({ x, y, element }) => {
      const grid = element()?.closest<HTMLElement>("[data-block]");
      const block = blocks.find(({ id }) => id === grid?.dataset.block);
      const from = plotRef.current?.getBoundingClientRect();
      if (!grid || !block || !from) return null;
      const at = grid.getBoundingClientRect();
      const [columns, rows] = view === "weeks" ? [block.weeks, 7] : [7, block.weeks];
      // A place in a gap is the next cell's, so that the tooltip doesn't flicker on the way.
      const place = (share: number, count: number) =>
        Math.min(count - 1, Math.max(0, Math.floor(share * count)));
      const left = place((from.left + x - at.left) / at.width, columns);
      const column = isMirrored() ? columns - 1 - left : left;
      const row = place((from.top + y - at.top) / at.height, rows);
      return view === "weeks" ? dayInBlock(block, column, row) : dayInBlock(block, row, column);
    },
    step: (from, key) => dayStep(days, blocks, view, isMirrored())(from, key),
    textAt: (day) => `${nameOf(day)}: ${textOf(day)}${isToday(day) ? `, ${todayLabel}` : ""}`,
    onPick: onPick && pick,
    place: keep,
  });
  const { active, index, show, hide, inUse, byPointer } = cursor;
  useEffect(() => {
    connect({ show, hide });
  }, [connect, show, hide]);

  // Neither a pointer nor the panel around it may scroll the page.
  const follow = inUse && !byPointer;
  useEffect(() => {
    if (!follow || active === null) return;
    const outline = plotRef.current?.querySelector(`[data-slot="${slot}-active"]`);
    // jsdom doesn't have it.
    outline?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [follow, active]);

  const place = useHeatmapPlace(plotRef, `${slot}-active`, active);
  const kind =
    active === null
      ? -1
      : (categories?.findIndex(({ key }) => key === days[active]?.category) ?? -1);
  const step = active === null || categories ? null : scale.stepOf(days[active]?.value);
  return (
    <>
      <ChartFigurePlot slot={slot} label={label} cursor={cursor} plotRef={plotRef}>
        <div
          data-slot={`${slot}-grid`}
          aria-hidden="true"
          className="select-none"
          // A press leaves the focus where it is, or it would go into what screen readers don't see.
          onMouseDown={(event) => event.preventDefault()}
        >
          <CalendarHeatmapGrid
            {...grid}
            cell={cell}
            gap={gap}
            marks={{
              today: today === undefined ? -1 : dates.indexOf(today),
              picked: pickedAt,
              active: active ?? -1,
            }}
          />
        </div>
        {active !== null && place ? (
          <ChartTooltip
            {...place}
            title={nameOf(active)}
            rows={[
              {
                // Set apart, or a right-to-left page writes "km 5".
                label: `\u2068${textOf(active)}\u2069`,
                value: "",
                ...(kind >= 0
                  ? { swatch: "bar", index: kind, color: categories?.[kind]?.color }
                  : step === null
                    ? {}
                    : { swatch: "cell", color: scale.colors[step] }),
              },
            ]}
            note={isToday(active) ? todayLabel : undefined}
          />
        ) : null}
      </ChartFigurePlot>
      {onPick ? (
        <MarkAction
          slot={`${slot}-action`}
          text={index === null ? hintLabel : nameOf(index)}
          actionLabel={index === null ? undefined : actionText(nameOf(index), index === pickedAt)}
          onAction={index === null ? undefined : () => pick(index)}
        />
      ) : null}
    </>
  );
}

/** The kinds of day with their colours and patterns. */
function Kinds({
  categories,
  noValueLabel,
}: {
  categories: readonly CalendarHeatmapCategory[];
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

/** One shade for each day over weeks and months, for habits and activity. */
export const CalendarHeatmap = forwardRef<HTMLElement, CalendarHeatmapProps>(
  function CalendarHeatmap(
    {
      data,
      from,
      to,
      view = "weeks",
      weekStartsOn,
      scale: options,
      categories,
      valueLabel,
      showDays = view === "weeks" ? "some" : "all",
      today,
      todayLabel = "Today",
      showTotal = false,
      legend = true,
      legendWords,
      rangeLabel,
      table = "months",
      totalLabel = "Total",
      highestLabel = "Highest day",
      nothingLabel = "Nothing",
      extremesLabel = "Total: {total}. Highest: {highest} on {highestAt}.",
      value,
      defaultValue,
      onValueChange,
      actionText = (day, picked) => `${picked ? "Deselect" : "Select"} ${day}`,
      hintLabel = "Point at a day to select it",
      size = "md",
      format,
      locale: givenLocale,
      indexLabel,
      noValueLabel = "No data",
      ...props
    },
    ref: ForwardedRef<HTMLElement>,
  ) {
    const locale = useFormatLocale(givenLocale);
    const firstDay = weekStartsOn ?? weekStartOf(locale);
    const days = useMemo(() => readDays(data, from, to), [data, from, to]);
    const blocks = useMemo(() => dayBlocks(days, view, firstDay), [days, view, firstDay]);
    const values = useMemo(() => days.map((day) => day.value), [days]);
    const scale = useMemo(() => colorSteps(values, options), [values, options]);
    const pointer = useRef<Pick<ChartCursor, "show" | "hide"> | null>(null);
    // Both here and not in the plot, which goes while the data is away.
    const keep = useRef<string | null>(null);
    const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
    const canPick =
      value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
    const connect = useCallback((cursor: Pick<ChartCursor, "show" | "hide">) => {
      pointer.current = cursor;
    }, []);

    const { full } = valueWriter(values, { locale, format, label: valueLabel });
    const kindOf = ({ category }: HeatmapDay) => categories?.find(({ key }) => key === category);
    const textOf = (day: HeatmapDay) => {
      if (!day.recorded) return nothingLabel;
      if (categories) return kindOf(day)?.label ?? noValueLabel;
      return day.value === null ? noValueLabel : full(day.value);
    };
    const countOf = (some: readonly HeatmapDay[], key: string) =>
      some.filter(({ category }) => category === key).length;
    const { sum, best } = sumDays(days);
    const known = (day: HeatmapDay) =>
      categories ? kindOf(day) !== undefined : day.value !== null;
    const isEmpty = !days.some(known);
    const missing = days.some((day) => day.recorded && !known(day)) ? noValueLabel : null;

    const months = () =>
      dayBlocks(days, "months", firstDay).map(({ id, from, count }) => {
        const some = days.slice(from, from + count);
        const { sum, best } = sumDays(some);
        return {
          header: formatDate(id, { locale, dateStyle: "long" }),
          cells: categories
            ? categories.map(({ key }) => String(countOf(some, key)))
            : best === null
              ? [noValueLabel, noValueLabel]
              : [
                  full(sum),
                  `${full(best.value as number)}, ${formatDate(best.date, { locale, dateStyle: "long" })}`,
                ],
        };
      });

    return (
      <ChartFigure
        {...props}
        ref={ref}
        slot={slot}
        empty={isEmpty}
        summaryText={
          categories
            ? categories.map(({ key, label }) => `${label}: ${countOf(days, key)}`).join(", ")
            : best
              ? fillTemplate(extremesLabel, {
                  total: full(sum),
                  highest: full(best.value as number),
                  highestAt: formatDate(best.date, { locale, dateStyle: "long" }),
                })
              : undefined
        }
        table={
          table === "days"
            ? {
                head: [indexLabel ?? "Day", props.label],
                rows: days.map((day) => ({
                  header: formatDate(day.date, { locale, dateStyle: "long" }),
                  cells: [textOf(day)],
                })),
              }
            : {
                head: [
                  indexLabel ?? "Month",
                  ...(categories
                    ? categories.map(({ label }) => label)
                    : [totalLabel, highestLabel]),
                ],
                rows: isEmpty ? [] : months(),
              }
        }
        handle={
          categories
            ? undefined
            : {
                label: props.label,
                rows: days.map(({ date }) => date),
                values: [values],
                visible: days.map((_, day) => day),
                series: [
                  {
                    ...seriesStyle(0),
                    key: "value",
                    label: props.label,
                    index: 0,
                    hidden: false,
                    dimmed: false,
                    muted: false,
                    axis: "start",
                    swatch: "cell",
                  },
                ],
                show: (day) => pointer.current?.show(day),
                hide: () => pointer.current?.hide(),
              }
        }
      >
        {showTotal && !categories ? (
          <p data-slot={`${slot}-total`} className="font-medium text-sm">
            <bdi>{full(sum)}</bdi>
          </p>
        ) : null}
        <CalendarPlot
          {...{ days, blocks, view, size, scale, categories, showDays, locale, today, todayLabel }}
          {...{ picked, keep, actionText, hintLabel, connect }}
          onPick={canPick ? setPicked : undefined}
          label={props.label}
          weekStartsOn={firstDay}
          textOf={(day) => textOf(days[day] as HeatmapDay)}
        />
        {legend ? (
          categories ? (
            <Kinds categories={categories} noValueLabel={missing} />
          ) : (
            <ChartScaleLegend
              slot={`${slot}-legend`}
              scale={scale}
              format={full}
              labels="words"
              words={legendWords}
              noValue={missing !== null}
              noValueLabel={noValueLabel}
              rangeLabel={rangeLabel}
            />
          )
        ) : null}
      </ChartFigure>
    );
  },
);
