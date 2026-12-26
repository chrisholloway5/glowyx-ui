"use client";

import { cn } from "cn";
import { type CSSProperties, type ReactNode, useEffect, useId, useState } from "react";
import { type ChartFrameView, useChartFrame } from "../../hooks/chart-context.js";
import { centredInside } from "../../lib/chart-axis-math.js";
import { spreadLabels } from "../../lib/chart-layout.js";
import { watchSizes } from "../../lib/chart-sizes.js";
import { linearTrend, percentile } from "../../lib/chart-stats.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { round } from "../../lib/chart-utils.js";
import type { Status } from "../../lib/status-styles.js";

// Physical sides: left-1 right-1 left-0. Labels stand at the ends of lines in a plot, which is never mirrored.

export type ChartAnnotationTone = Exclude<Status, "info">;

/** A place on the index axis: the row's text, or a time or a number on those axes. */
export type ChartIndexPlace = string | number;

/** What the page knows about the numbers. Plain data, so a server component can hand it over. */
export type ChartAnnotation =
  | {
      type: "line";
      /** The axis that `at` is a place on. */
      axis: "value" | "index";
      at: ChartIndexPlace;
      label?: string | undefined;
      tone?: ChartAnnotationTone | undefined;
      /** Default true. */
      dash?: boolean | undefined;
    }
  | {
      type: "band";
      axis: "value" | "index";
      from: ChartIndexPlace;
      to: ChartIndexPlace;
      label?: string | undefined;
      tone?: ChartAnnotationTone | undefined;
    }
  | {
      type: "event";
      at: ChartIndexPlace;
      label: string;
      description?: string | undefined;
      /** Default "dot". */
      icon?: "flag" | "dot" | "number" | undefined;
    }
  | { type: "note"; at: ChartIndexPlace; value: number; text: string }
  | {
      type: "average" | "median" | "trend";
      /**
       * The key of the series. Default the first that shows. In a stack leave it out: the line is then one of the whole,
       * because the place of a single layer goes up and down with those below it.
       */
      series?: string | undefined;
      /** Default "Average", "Median" or "Trend", with the name of the series where there are several. */
      label?: string | undefined;
    };

type Shape =
  /** `across` is as the screen has it: from left to right. */
  | { kind: "line"; across: boolean; place: number; dash: boolean }
  | { kind: "band"; across: boolean; from: number; to: number }
  | { kind: "trend"; from: { x: number; y: number }; to: { x: number; y: number } }
  | { kind: "note"; x: number; y: number }
  | { kind: "event"; place: number; icon: "flag" | "dot" | "number"; number: number };

/** An annotation that has a place. */
export interface PlacedAnnotation {
  key: string;
  shape: Shape;
  tone: ChartAnnotationTone;
  /** What stands in the plot. */
  label: string;
  /** All of it in words, for the hidden list. */
  words: string;
  /** What is said on a row, or null where it doesn't reach. */
  textAt: (row: number) => string | null;
}

// The library has no Node types; bundlers replace this whole expression.
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

/**
 * The values that the axis has to reach, so that no target lies outside of the chart. `read` makes a value of a place, for
 * an axis of times.
 */
export function annotationReach(
  items: readonly ChartAnnotation[],
  read: (at: ChartIndexPlace) => number | null = Number,
): number[] {
  const values = items.flatMap((item) => {
    if (item.type === "note") return [item.value];
    if (item.type === "line" && item.axis === "value") return [read(item.at)];
    if (item.type === "band" && item.axis === "value") return [read(item.from), read(item.to)];
    return [];
  });
  return values.filter((value): value is number => value !== null && Number.isFinite(value));
}

/**
 * Works out where each annotation stands. One whose place the data doesn't have is left out, here and in the list: no
 * line at a wrong place.
 */
export function placeAnnotations(
  items: readonly ChartAnnotation[],
  frame: ChartFrameView,
  between = "{from} to {to}",
): PlacedAnnotation[] {
  const upright = frame.orientation === "vertical";
  let events = 0;
  const near = (place: number, row: number) => frame.indexScale.nearest(place) === row;

  return items.flatMap((item, i): PlacedAnnotation[] => {
    const key = `${item.type}-${i}`;
    const base = { key, tone: "default" as const, textAt: () => null };

    if (item.type === "line" || item.type === "band") {
      const { axis, label, tone = "default" } = item;
      const ends = item.type === "line" ? [item.at] : [item.from, item.to];
      const across = (axis === "value") === upright;
      if (axis === "value") {
        const values = ends.flatMap((end) => frame.readLevel(end) ?? []).sort((a, b) => a - b);
        if (values.length < ends.length) return [];
        const [from = 0, to = from] = values;
        const texts = values.map((value) => frame.formatLevel(value));
        const said =
          texts.length > 1
            ? fillTemplate(between, { from: texts[0] ?? "", to: texts[1] ?? "" })
            : (texts[0] ?? "");
        const places = [frame.y(from), frame.y(to)].sort((a, b) => a - b) as [number, number];
        return [
          {
            ...base,
            tone,
            label: label ?? said,
            words: label ? `${label}: ${said}` : said,
            shape:
              item.type === "line"
                ? { kind: "line", across, place: places[0], dash: item.dash !== false }
                : { kind: "band", across, from: places[0], to: places[1] },
          },
        ];
      }
      const places = ends.map((end) => frame.placeOf(end));
      const [from, to = from] = places;
      if (from === null || from === undefined || to === null || to === undefined) return [];
      const texts = ends.map((end) => frame.indexText(end));
      const said =
        texts.length > 1
          ? fillTemplate(between, { from: texts[0] ?? "", to: texts[1] ?? "" })
          : (texts[0] ?? "");
      const words = label ? `${said}: ${label}` : said;
      if (item.type === "line") {
        return [
          {
            ...base,
            tone,
            label: label ?? said,
            words,
            shape: { kind: "line", across, place: from, dash: item.dash !== false },
            textAt: (row) => (near(from, row) ? (label ?? null) : null),
          },
        ];
      }
      // Whole bands, however wide the two at the ends are.
      const edges = [from, to].flatMap((place) => {
        const row = frame.band > 0 ? frame.indexScale.nearest(place) : null;
        const own =
          row === null || Math.abs(frame.x(row) - place) > 1e-6 ? null : frame.extent(row);
        return own ? [own.from, own.to] : [place - frame.band / 2, place + frame.band / 2];
      });
      const low = Math.min(...edges);
      const high = Math.max(...edges);
      return [
        {
          ...base,
          tone,
          label: label ?? said,
          words,
          shape: { kind: "band", across, from: low, to: high },
          textAt: (row) => {
            const at = frame.x(row);
            return label && at >= low - 1e-6 && at <= high + 1e-6 ? label : null;
          },
        },
      ];
    }

    if (item.type === "event" || item.type === "note") {
      const number = item.type === "event" ? ++events : 0;
      const place = frame.placeOf(item.at);
      if (place === null) return [];
      const at = frame.indexText(item.at);
      if (item.type === "note") {
        const level = frame.y(item.value);
        return [
          {
            ...base,
            label: item.text,
            words: `${at}: ${item.text}`,
            shape: { kind: "note", ...(upright ? { x: place, y: level } : { x: level, y: place }) },
            textAt: (row) => (near(place, row) ? item.text : null),
          },
        ];
      }
      const full = item.description ? `${item.label}, ${item.description}` : item.label;
      return [
        {
          ...base,
          label: item.label,
          words: `${at}: ${full}`,
          shape: { kind: "event", place, icon: item.icon ?? "dot", number },
          textAt: (row) => (near(place, row) ? full : null),
        },
      ];
    }

    const drawn = frame.series.filter(({ hidden, muted }) => !hidden && !muted);
    const series =
      item.series === undefined ? drawn[0] : frame.series.find(({ key }) => key === item.series);
    if (!series || series.hidden) return [];
    const whole = frame.stacked && frame.series.length > 1;
    if (whole && item.series !== undefined) {
      const id = `${frame.label} ${item.type} ${item.series}`;
      if (process.env.NODE_ENV !== "production" && !warned.has(id)) {
        warned.add(id);
        console.warn(
          `The chart "${frame.label}" is stacked, where the ${item.type} of "${item.series}" alone has no place. Leave its series out for one of the whole.`,
        );
      }
      return [];
    }
    const measured = whole ? drawn : [series];
    const pairs = frame.visible.flatMap((row) => {
      const parts = measured.flatMap(({ index }) => frame.values[index]?.[row] ?? []);
      const x = frame.indexScale.values[row] ?? null;
      if (x === null || parts.length === 0) return [];
      return [{ x, y: parts.reduce((sum, part) => sum + part, 0), row }];
    });
    if (pairs.length < 2) return [];
    const write = (value: number) => frame.formatValue(value, whole ? undefined : series.index);
    // Its height alone doesn't say whose it is.
    const several = frame.series.filter(({ muted }) => !muted).length > 1;
    const named = (word: string) =>
      several ? `${word} (${whole ? frame.totalLabel : series.label})` : word;
    if (item.type === "trend") {
      const trend = linearTrend(pairs);
      const first = pairs[0];
      const last = pairs[pairs.length - 1];
      if (!trend || !first || !last) return [];
      const [from, to] = [first, last].map(({ x }) => trend.intercept + trend.slope * x) as [
        number,
        number,
      ];
      const label = item.label ?? named("Trend");
      return [
        {
          ...base,
          label,
          words: `${label}: ${fillTemplate(between, { from: write(from), to: write(to) })}`,
          shape: {
            kind: "trend",
            from: frame.point(first.row, from, series.axis),
            to: frame.point(last.row, to, series.axis),
          },
        },
      ];
    }
    const values = pairs.map(({ y }) => y);
    const exact =
      item.type === "average"
        ? values.reduce((sum, value) => sum + value / values.length, 0)
        : (percentile(values, 50) as number);
    // To three figures or to whole numbers: an average of counts would be 82.16666.
    const digits = Math.max(0, 2 - Math.floor(Math.log10(Math.abs(exact) || 1)));
    const level = Number(exact.toFixed(Math.min(20, digits)));
    const label = `${item.label ?? named(item.type === "average" ? "Average" : "Median")}: ${write(level)}`;
    return [
      {
        ...base,
        label,
        words: label,
        shape: { kind: "line", across: upright, place: frame.y(level, series.axis), dash: true },
      },
    ];
  });
}

/** What the slider says after a row's values. */
export const annotationTexts = (placed: readonly PlacedAnnotation[], row: number): string[] => [
  ...new Set(placed.flatMap(({ textAt }) => textAt(row) ?? [])),
];

const colors: Record<ChartAnnotationTone, string> = {
  default: "color-mix(in oklch, var(--foreground, currentColor) 60%, transparent)",
  success: "var(--success, oklch(0.55 0.13 150))",
  warning: "var(--warning, oklch(0.75 0.15 75))",
  error: "var(--destructive, oklch(0.58 0.2 27))",
};
/** A dash for each tone, so that two limits differ without colour. */
const dashes: Record<ChartAnnotationTone, string> = {
  default: "6 4",
  success: "12 4",
  warning: "2 3",
  error: "8 3 2 3",
};

const toneOf = (tone: ChartAnnotationTone) => ({ "--chart-tone": colors[tone] }) as CSSProperties;

/** About how high the plot is, to keep labels apart on the server, too. Only their distances come from it. */
const nominal = { sm: 112, md: 200, lg: 320 } as const;
const LINE = 20;

const pill =
  "pointer-events-none absolute max-w-(--glowyx-chart-annotations-width,45cqi) truncate rounded-(--glowyx-chart-annotations-radius,--theme(--radius-sm)) border border-border bg-card px-1 text-foreground leading-4 [print-color-adjust:exact]";

// All of it is hidden from screen readers, who have the list, where each name comes with its place.

/** The names of lines and bands that run across, spread so that none covers the next; and of the upright ones, in rows. */
function Labels({ placed }: { placed: readonly PlacedAnnotation[] }) {
  const { slot, size } = useChartFrame("ChartAnnotations");
  const height = nominal[size];
  const px = (place: number) => (place / 100) * height;

  let across = placed.flatMap((item) => {
    const { shape } = item;
    const place =
      shape.kind === "line" && shape.across
        ? shape.place
        : shape.kind === "band" && shape.across
          ? shape.from
          : shape.kind === "trend"
            ? shape.to.y
            : null;
    if (place === null || place < -1e-6 || place > 100 + 1e-6) return [];
    const at = Math.max(0, Math.min(100, place));
    // A band's name hangs in it. A line's stands on it, but not above the plot's edge.
    const inside = shape.kind === "band" || px(at) < LINE;
    return [
      { item, at, wish: px(at) + (inside ? 1 : -1) * (LINE / 2 + 1), band: shape.kind === "band" },
    ];
  });
  // Too many for the height: the shorter names go. All stay in the list.
  const room = Math.floor(height / LINE);
  if (across.length > room) {
    const kept = new Set(
      [...across].sort((a, b) => b.item.label.length - a.item.label.length).slice(0, room),
    );
    across = across.filter((entry) => kept.has(entry));
  }
  // Bands are named at one end and lines at the other, so only those of one kind can meet.
  const level = [true, false].flatMap((band) => {
    const group = across.filter((entry) => entry.band === band);
    const tops = spreadLabels(
      group.map(({ wish }) => wish - LINE / 2),
      LINE,
      height - LINE,
    );
    return group.map((entry, i) => ({ ...entry, shift: (tops[i] as number) - px(entry.at) }));
  });

  const upright = placed
    .flatMap((item) => {
      const { shape } = item;
      if (shape.kind === "line" && !shape.across) return [{ item, at: shape.place, line: true }];
      if (shape.kind === "band" && !shape.across) {
        const from = Math.max(0, shape.from);
        const to = Math.min(100, shape.to);
        return to < from ? [] : [{ item, at: (from + to) / 2, line: false }];
      }
      return [];
    })
    .filter(({ at }) => at >= -1e-6 && at <= 100 + 1e-6)
    .sort((a, b) => a.at - b.at);
  // One that may touch the name before it goes a row down.
  const ends: number[] = [];
  const rows = upright.map(({ item, at }) => {
    const half = Math.min(22, item.label.length * 0.9 + 1);
    let row = ends.findIndex((end) => end <= at - half);
    if (row < 0) row = ends.length;
    ends[row] = at + half;
    return row;
  });

  return (
    <>
      {level.map(({ item, at, shift, band }) => (
        <span
          key={item.key}
          data-slot={`${slot}-annotation-label`}
          aria-hidden="true"
          dir="auto"
          className={cn(pill, band ? "left-1" : "right-1")}
          style={{ top: `calc(${round(at)}% + ${round(shift)}px)` }}
          suppressHydrationWarning
        >
          {item.label}
        </span>
      ))}
      {upright.map(({ item, at, line }, i) => (
        <span
          key={item.key}
          data-slot={`${slot}-annotation-label`}
          aria-hidden="true"
          dir="auto"
          className={cn(pill, "left-0")}
          style={{
            left: `${round(at)}%`,
            top: (rows[i] as number) * LINE + 2,
            // A line's name stands at its side, on the one with more room.
            translate: line
              ? at < 50
                ? "4px 0"
                : "calc(-100% - 4px) 0"
              : `${centredInside(at)} 0`,
          }}
        >
          {item.label}
        </span>
      ))}
      {placed.map(({ key, shape, label }) =>
        shape.kind === "note" && shape.x >= -1e-6 && shape.x <= 100 + 1e-6 ? (
          <span key={key} aria-hidden="true">
            <span
              data-slot={`${slot}-annotation-note`}
              className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-foreground bg-card [print-color-adjust:exact]"
              style={{ left: `${round(shape.x)}%`, top: `${round(shape.y)}%` }}
            />
            <span
              data-slot={`${slot}-annotation-label`}
              dir="auto"
              className={pill}
              style={{
                left: `${round(shape.x)}%`,
                top: `${round(shape.y)}%`,
                translate: `${centredInside(shape.x)} ${px(shape.y) < 28 ? "8px" : "calc(-100% - 8px)"}`,
              }}
            >
              {label}
            </span>
          </span>
        ) : null,
      )}
    </>
  );
}

/** Two events nearer than this to each other share a marker, in pixels. */
const MARKER = 24;

/** The round markers on the index axis, each with its stem. Those that would touch are one, with their number. */
function Events({ placed }: { placed: readonly PlacedAnnotation[] }) {
  const { slot, orientation, plotRef } = useChartFrame("ChartAnnotations");
  // Until a browser has measured it, the plot counts as 600px wide.
  const [length, setLength] = useState(600);
  const upright = orientation === "vertical";
  useEffect(() => {
    const plot = plotRef.current;
    if (!plot) return;
    return watchSizes([plot], () =>
      setLength((upright ? plot.clientWidth : plot.clientHeight) || 600),
    );
  }, [plotRef, upright]);

  const events = placed
    .flatMap(({ key, shape }) => (shape.kind === "event" ? [{ key, ...shape }] : []))
    .filter(({ place }) => place >= -1e-6 && place <= 100 + 1e-6)
    .sort((a, b) => a.place - b.place);
  const groups: (typeof events)[] = [];
  for (const event of events) {
    const open = groups[groups.length - 1];
    const before = open?.[open.length - 1];
    if (open && before && ((event.place - before.place) / 100) * length < MARKER) open.push(event);
    else groups.push([event]);
  }

  return (
    <>
      {groups.map((group) => {
        const [first] = group;
        if (!first) return null;
        const last = group[group.length - 1] as typeof first;
        const at = (first.place + last.place) / 2;
        let inside: ReactNode;
        if (group.length > 1) {
          inside =
            first.icon === "number" ? `${first.number}–${last.number}` : String(group.length);
        } else if (first.icon === "number") inside = String(first.number);
        else if (first.icon === "flag") {
          inside = (
            <svg
              aria-hidden="true"
              data-slot={`${slot}-event-icon`}
              viewBox="0 0 10 10"
              className="size-2.5 fill-current"
            >
              <path d="M2 0.5H3V1H9L7.5 3.25L9 5.5H3V9.5H2Z" />
            </svg>
          );
        } else {
          inside = (
            <span data-slot={`${slot}-event-dot`} className="size-1.5 rounded-full bg-current" />
          );
        }
        return (
          <span
            key={first.key}
            data-slot={`${slot}-event`}
            data-count={group.length}
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute flex",
              upright
                ? "inset-y-0 -translate-x-1/2 flex-col items-center justify-end"
                : "inset-x-0 -translate-y-1/2 flex-row-reverse items-center justify-end",
            )}
            style={upright ? { left: `${round(at)}%` } : { top: `${round(at)}%` }}
          >
            <span
              data-slot={`${slot}-event-stem`}
              className={cn(
                "bg-foreground/25 [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
                upright ? "h-full w-px" : "h-px w-full",
              )}
            />
            <span
              data-slot={`${slot}-event-marker`}
              className={cn(
                "flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full border border-foreground/40 bg-card px-1 font-medium text-foreground tabular-nums leading-none [print-color-adjust:exact]",
                // It sits on the axis itself.
                upright ? "-my-2.5" : "-mx-2.5",
              )}
            >
              {inside}
            </span>
          </span>
        );
      })}
    </>
  );
}

function Drawn({
  placed,
  layer,
}: {
  placed: readonly PlacedAnnotation[];
  layer: "back" | "front";
}) {
  const { slot } = useChartFrame("ChartAnnotations");
  if (layer === "back") {
    return (
      <>
        {placed.map(({ key, shape, tone }) => {
          if (shape.kind !== "band") return null;
          const from = Math.max(0, shape.from);
          const to = Math.min(100, shape.to);
          if (to < from) return null;
          return (
            <span
              key={key}
              data-slot={`${slot}-annotation-band`}
              data-tone={tone}
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute border-(--chart-tone) bg-[color-mix(in_oklch,var(--chart-tone)_calc(8%_+_6%_*_var(--glow-dark,0)),transparent)] [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText] forced-colors:border-dashed",
                "border-t-[1.5px]",
                shape.across ? "inset-x-0" : "inset-y-0",
              )}
              style={{
                ...toneOf(tone),
                ...(shape.across
                  ? { top: `${round(from)}%`, height: `${round(to - from)}%` }
                  : { left: `${round(from)}%`, width: `${round(to - from)}%` }),
              }}
            />
          );
        })}
      </>
    );
  }
  const lines = placed.flatMap(({ key, shape, tone }) => {
    if (shape.kind === "trend") return [{ key, tone, dash: true, from: shape.from, to: shape.to }];
    if (shape.kind !== "line" || shape.place < -1e-6 || shape.place > 100 + 1e-6) return [];
    const { across, place, dash } = shape;
    return [
      across
        ? { key, tone, dash, from: { x: 0, y: place }, to: { x: 100, y: place } }
        : { key, tone, dash, from: { x: place, y: 0 }, to: { x: place, y: 100 } },
    ];
  });
  return (
    <>
      {lines.length > 0 ? (
        <svg
          aria-hidden="true"
          data-slot={`${slot}-annotation-lines`}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full overflow-visible"
        >
          {lines.map(({ key, tone, dash, from, to }) => (
            <line
              key={key}
              data-slot={`${slot}-annotation-line`}
              data-tone={tone}
              x1={round(from.x)}
              y1={round(from.y)}
              x2={round(to.x)}
              y2={round(to.y)}
              strokeWidth={1.5}
              strokeDasharray={dash ? dashes[tone] : undefined}
              className="stroke-(--chart-tone) [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]"
              style={toneOf(tone)}
            />
          ))}
        </svg>
      ) : null}
      {placed.some(({ shape }) => shape.kind === "event") ? <Events placed={placed} /> : null}
      <Labels placed={placed} />
    </>
  );
}

/** The same in words, for a screen reader. */
export function AnnotationList({
  slot,
  placed,
}: {
  slot: string;
  placed: readonly PlacedAnnotation[];
}) {
  if (placed.length === 0) return null;
  return (
    <ul data-slot={`${slot}-annotations`} className="sr-only">
      {placed.map(({ key, words }) => (
        <li key={key} suppressHydrationWarning>
          {words}
        </li>
      ))}
    </ul>
  );
}

export interface ChartAnnotationsProps {
  items: readonly ChartAnnotation[];
  /**
   * Bands belong below the marks and lines above them. A plot draws its two layers itself; without one, both are drawn
   * where this stands. Default both.
   */
  layer?: "back" | "front" | undefined;
  /** Joins the two ends of a band in words. Default "{from} to {to}". */
  betweenLabel?: string | undefined;
}

/**
 * Targets, limits, shaded stretches, events and notes in a chart. Every chart takes them as `annotations`, and then the
 * value axis reaches them from the first paint on. Use this part for what an add-on brings with it.
 */
export function ChartAnnotations({ items, layer, betweenLabel }: ChartAnnotationsProps) {
  const frame = useChartFrame("ChartAnnotations");
  const placed = placeAnnotations(items, frame, betweenLabel);
  const id = useId();
  const { contribute } = frame;
  const alone = layer === undefined;
  const words = placed.map(({ words }) => words).join(". ");
  const reach = annotationReach(items, frame.readLevel).join(" ");
  // biome-ignore lint/correctness/useExhaustiveDependencies: the words and the values stand for the items
  useEffect(() => {
    if (!alone) return;
    contribute(id, {
      reach: annotationReach(items, frame.readLevel),
      summary: words && `${words}.`,
      textAt: (row) => annotationTexts(placed, row).join(", ") || null,
    });
    return () => contribute(id, null);
    // eslint-disable-next-line -- what it depends on is chosen on purpose
  }, [alone, contribute, id, words, reach]);

  return (
    <>
      {layer === "front" ? null : <Drawn placed={placed} layer="back" />}
      {layer === "back" ? null : <Drawn placed={placed} layer="front" />}
    </>
  );
}
