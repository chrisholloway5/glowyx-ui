"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, useMemo, useRef } from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { type ChartCursorKey, useChartCursor } from "../../hooks/use-chart-cursor.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import type { PartProps } from "../../hooks/use-part.js";
import { readTime, type TimeValue } from "../../lib/chart-time.js";
import { seriesColor } from "../../lib/chart-utils.js";
import { EVENT_SLOTS, eventPaths, eventPlaces } from "../../lib/event-strip-math.js";
import { ChartFigure, ChartFigurePlot, type ChartFigureProps } from "./chart-figure.js";
import { ChartTooltip } from "./chart-tooltip.js";
import { MarkAction } from "./mark-action.js";

export interface EventStripRow {
  id: string;
  label: string;
  /** In any order. */
  events: readonly TimeValue[];
  /** Any CSS colour. Default the chart colour of its place. */
  tone?: string | undefined;
}

export interface EventStripLabels {
  time: string;
  events: (count: number) => string;
  stretch: (name: string, events: string, from: string, to: string) => string;
  none: (name: string) => string;
  unaligned: (name: string) => string;
  select: (name: string) => string;
  deselect: (name: string) => string;
  hint: string;
  summary: (events: string, rows: number) => string;
}

export interface EventStripOwnProps
  extends Omit<ChartFigureProps, "animate" | "format" | "size" | "noValueLabel"> {
  rows: readonly EventStripRow[];
  /** Where the line begins. Default the first event. Lined up, milliseconds from the shared event. */
  from?: TimeValue | undefined;
  /** Default the last event. */
  to?: TimeValue | undefined;
  /** For each row the time of one shared event, which then stands at 0. Default none. */
  alignOn?: Record<string, TimeValue> | undefined;
  /** Moments marked across all rows. Lined up, `at` is milliseconds from the shared event. */
  markers?: readonly { at: TimeValue; label: string }[] | undefined;
  /** 24 or 32px for each row. Default "md". */
  rowHeight?: "sm" | "md" | undefined;
  /** The picked row, by its id. With it or `onValueChange` rows can be picked. */
  value?: string | null | undefined;
  /** Default none. */
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string | null) => void) | undefined;
  /** Whose clock and calendar the times show, as an IANA name. Default "UTC". */
  timeZone?: string | undefined;
  /** The other words. Default English. */
  labels?: Partial<EventStripLabels> | undefined;
}

export type EventStripProps = EventStripOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "event-strip";
const words: EventStripLabels = {
  time: "Time",
  events: (count) => (count === 1 ? "1 event" : `${count} events`),
  stretch: (name, events, from, to) => `${name}, ${events} between ${from} and ${to}`,
  none: (name) => `${name}, no events`,
  unaligned: (name) => `${name}, nothing to line it up on`,
  select: (name) => `Select ${name}`,
  deselect: (name) => `Deselect ${name}`,
  hint: "Point at a row to select it",
  summary: (events, rows) => `${events} in ${rows} rows.`,
};
const heights = { sm: "h-6", md: "h-8" } as const;
const strengths = { 1: 0.55, 2: 0.8, 3: 1 } as const;

interface Mark {
  row: number;
  /** Where its stretch begins, or null for a row without events. */
  at: number | null;
  count: number;
}

/** Every single event as a thin stroke on a time line, a row for each source. */
export const EventStrip = forwardRef<HTMLElement, EventStripProps>(function EventStrip(
  {
    rows,
    from,
    to,
    alignOn,
    markers = [],
    rowHeight = "md",
    value,
    defaultValue = null,
    onValueChange,
    timeZone = "UTC",
    labels: givenLabels,
    locale: given,
    indexLabel,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(given);
  // The button under the chart goes with the last of the data: the focus then waits in the empty box.
  const rootRef = useRef<HTMLElement>(null);
  useFocusHandover(rootRef, rows, () =>
    rootRef.current?.querySelector<HTMLElement>(`[data-slot="${slot}-empty"]`),
  );
  const labels = { ...words, ...givenLabels };
  const places = useMemo(
    () => eventPlaces(rows, { from, to, alignOn, timeZone }),
    [rows, from, to, alignOn, timeZone],
  );
  const span = places.to - places.from;
  const share = (at: number) => (at - places.from) / span;

  const fine = places.stretch < 60_000;
  const long = span >= 86_400_000;
  const clock = new Intl.DateTimeFormat(locale, {
    timeZone,
    ...(long ? { day: "numeric", month: "short" } : {}),
    hour: "2-digit",
    minute: "2-digit",
    ...(fine ? { second: "2-digit" } : {}),
    hourCycle: "h23",
  });
  // Lined up, a time is how long after the shared event.
  const after = (at: number) => {
    const [size, unit] =
      span >= 172_800_000
        ? ([86_400_000, "day"] as const)
        : span >= 7_200_000
          ? ([3_600_000, "hour"] as const)
          : span >= 120_000
            ? ([60_000, "minute"] as const)
            : ([1000, "second"] as const);
    return new Intl.NumberFormat(locale, {
      style: "unit",
      unit,
      signDisplay: "exceptZero",
      maximumFractionDigits: 1,
    }).format(at / size);
  };
  const time = (at: number) => (alignOn ? after(at) : clock.format(at));

  const marks = places.rows.flatMap<Mark>((row, i) =>
    row.stretches.length === 0
      ? [{ row: i, at: null, count: 0 }]
      : row.stretches.map(({ at, count }) => ({ row: i, at, count })),
  );
  const textOf = (mark: Mark | undefined) => {
    const name = rows[mark?.row ?? 0]?.label ?? "";
    if (!mark) return "";
    if (mark.at === null)
      return places.rows[mark.row]?.unaligned ? labels.unaligned(name) : labels.none(name);
    return labels.stretch(
      name,
      labels.events(mark.count),
      time(mark.at),
      time(mark.at + places.stretch),
    );
  };

  const [picked, setPicked] = useOwnState(value, defaultValue, onValueChange);
  const canPick = value !== undefined || onValueChange !== undefined;
  const pick = (id: string) => setPicked(id === picked ? null : id);
  const rowId = (mark: Mark | undefined) => rows[mark?.row ?? 0]?.id ?? "";

  /** The mark of a row that is nearest to a time. */
  const nearest = (row: number, at: number) => {
    let best: number | null = null;
    let least = Number.POSITIVE_INFINITY;
    marks.forEach((mark, i) => {
      const off = Math.abs((mark.at ?? at) + places.stretch / 2 - at);
      if (mark.row === row && off < least) {
        best = i;
        least = off;
      }
    });
    return best;
  };
  const step = (now: number, key: ChartCursorKey) => {
    const mark = marks[now];
    if (!mark || key === "Backspace" || key === "PageUp" || key === "PageDown") return null;
    if (key === "ArrowUp" || key === "ArrowDown") {
      const next = mark.row + (key === "ArrowUp" ? -1 : 1);
      return nearest(next, (mark.at ?? places.from) + places.stretch / 2) ?? now;
    }
    if (key === "ArrowLeft" || key === "ArrowRight") {
      const next = now + (key === "ArrowLeft" ? -1 : 1);
      return marks[next]?.row === mark.row ? next : now;
    }
    if (key === "Home") return marks.findIndex((m) => m.row === mark.row);
    if (key === "End") return marks.map((m) => m.row).lastIndexOf(mark.row);
    return null;
  };

  const plotRef = useRef<HTMLDivElement>(null);
  const cursor = useChartCursor({
    items: marks.map((mark) => `${rowId(mark)} ${mark.at}`),
    plotRef,
    start: 0,
    step,
    locate: ({ x, y, width, height }) =>
      nearest(
        Math.min(rows.length - 1, Math.max(0, Math.floor((y / height) * rows.length))),
        places.from + (x / width) * span,
      ),
    textAt: (i) => textOf(marks[i]),
    onPick: canPick ? (i) => pick(rowId(marks[i])) : undefined,
  });
  const active = cursor.active === null ? undefined : marks[cursor.active];
  const last = cursor.index === null ? undefined : marks[cursor.index];
  const lastRow = last === undefined ? undefined : rows[last.row];

  const total = places.rows.reduce(
    (all, row) => all + row.stretches.reduce((sum, s) => sum + s.count, 0),
    0,
  );
  const stretches = [...new Set(places.rows.flatMap((row) => row.stretches.map((s) => s.at)))].sort(
    (a, b) => a - b,
  );
  const counts = places.rows.map((row) => new Map(row.stretches.map((s) => [s.at, s.count])));
  const lines = markers.flatMap(({ at, label }) => {
    const read = readTime(at, timeZone);
    return read === null || read < places.from || read > places.to ? [] : [{ at: read, label }];
  });
  const zero = alignOn && places.from <= 0 && places.to >= 0;

  return (
    <ChartFigure
      {...props}
      ref={useMergedRefs(ref, rootRef)}
      slot={slot}
      // Nothing in it has a width of its own: in a row that doesn't stretch it would be 0 wide.
      classes="w-full"
      empty={rows.length === 0 || (total === 0 && !places.rows.some((row) => row.unaligned))}
      summaryText={labels.summary(labels.events(total), rows.length)}
      table={{
        head: [indexLabel ?? labels.time, ...rows.map((row) => row.label)],
        rows: stretches.map((at) => ({
          header: time(at),
          cells: counts.map((count) => String(count.get(at) ?? 0)),
        })),
      }}
    >
      <div data-slot={`${slot}-body`} dir="ltr" className="flex min-w-0 gap-2">
        <div
          data-slot={`${slot}-names`}
          aria-hidden="true"
          className="flex w-1/4 max-w-32 shrink-0 flex-col"
        >
          {rows.map((row, i) => (
            <span
              key={row.id}
              data-slot={`${slot}-name`}
              data-picked={picked === row.id ? "" : undefined}
              title={row.label}
              className={cn(
                "flex min-w-0 items-center text-muted-foreground data-picked:font-semibold data-picked:text-foreground",
                heights[rowHeight],
              )}
            >
              <bdi data-slot={`${slot}-name-text`} className="min-w-0 truncate">
                {row.label}
              </bdi>
              {places.rows[i]?.unaligned ? " *" : ""}
            </span>
          ))}
        </div>
        <div data-slot={`${slot}-lines`} className="flex min-w-0 flex-1 flex-col">
          <ChartFigurePlot slot={slot} label={props.label} cursor={cursor} plotRef={plotRef}>
            <div
              data-slot={`${slot}-rows`}
              aria-hidden="true"
              className="pointer-events-none flex flex-col"
            >
              {rows.map((row, i) => (
                <div
                  key={row.id}
                  data-slot={`${slot}-row`}
                  data-active={active?.row === i ? "" : undefined}
                  data-picked={picked === row.id ? "" : undefined}
                  className={cn(
                    "relative border-border border-b data-active:bg-accent data-picked:border-foreground data-picked:border-b-2",
                    heights[rowHeight],
                  )}
                >
                  <svg
                    data-slot={`${slot}-strokes`}
                    aria-hidden="true"
                    // One place wider on each side, for the strokes at the very ends.
                    viewBox={`-1 0 ${EVENT_SLOTS + 2} 1`}
                    preserveAspectRatio="none"
                    className="absolute inset-y-1 h-[calc(100%-0.5rem)] w-full overflow-hidden [print-color-adjust:exact]"
                  >
                    {eventPaths(places.rows[i]?.slots ?? new Map()).map(({ strength, d }) => (
                      <path
                        key={strength}
                        data-slot={`${slot}-stroke`}
                        data-strength={strength}
                        d={d}
                        fill="none"
                        stroke={row.tone ?? seriesColor(undefined, i)}
                        strokeOpacity={strengths[strength]}
                        strokeWidth={strength === 3 ? 2 : 1.5}
                        vectorEffect="non-scaling-stroke"
                        className="forced-colors:stroke-[CanvasText]"
                      />
                    ))}
                  </svg>
                </div>
              ))}
              {[...(zero ? [{ at: 0, label: "0" }] : []), ...lines].map(({ at, label }) => (
                <span
                  key={`${at} ${label}`}
                  data-slot={`${slot}-marker`}
                  className="absolute inset-y-0 border-foreground border-s border-dashed forced-colors:border-[CanvasText]"
                  style={{ left: `${share(at) * 100}%` }}
                />
              ))}
            </div>
            {active ? (
              <ChartTooltip
                x={
                  share(
                    (active.at ?? places.from) + (active.at === null ? 0 : places.stretch / 2),
                  ) * 100
                }
                y={(active.row / rows.length) * 100}
                title={rows[active.row]?.label ?? ""}
                rows={[
                  {
                    label: active.at === null ? "" : time(active.at),
                    value: labels.events(active.count),
                  },
                ]}
              />
            ) : null}
          </ChartFigurePlot>
          <div
            data-slot={`${slot}-axis`}
            className="flex min-w-0 flex-wrap justify-between gap-x-2 pt-1 text-muted-foreground tabular-nums"
          >
            {[places.from, places.from + span / 2, places.to].map((at) => (
              <span key={at} data-slot={`${slot}-tick`} suppressHydrationWarning>
                {time(at)}
              </span>
            ))}
          </div>
        </div>
      </div>
      {lines.length > 0 || places.rows.some((row) => row.unaligned) ? (
        <ul
          data-slot={`${slot}-notes`}
          className="flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-muted-foreground"
        >
          {lines.map(({ at, label }) => (
            <li key={`${at} ${label}`} data-slot={`${slot}-note`} className="wrap-anywhere min-w-0">
              <bdi suppressHydrationWarning>{`${label}: ${time(at)}`}</bdi>
            </li>
          ))}
          {rows.map((row, i) =>
            places.rows[i]?.unaligned ? (
              <li key={row.id} data-slot={`${slot}-note`} className="wrap-anywhere min-w-0">
                <bdi>{`* ${labels.unaligned(row.label)}`}</bdi>
              </li>
            ) : null,
          )}
        </ul>
      ) : null}
      {canPick ? (
        <MarkAction
          slot={`${slot}-action`}
          text={lastRow ? textOf(last) : labels.hint}
          actionLabel={
            lastRow
              ? (lastRow.id === picked ? labels.deselect : labels.select)(lastRow.label)
              : undefined
          }
          onAction={lastRow ? () => pick(lastRow.id) : undefined}
        />
      ) : null}
    </ChartFigure>
  );
});
