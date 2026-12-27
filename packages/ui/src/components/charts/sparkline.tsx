"use client";

import { forwardRef, useId } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { toneStyle } from "../../lib/chart-marks.js";
import { type ChartSummaryText, fillTemplate, summarizeSeries } from "../../lib/chart-summary.js";
import {
  areaPath,
  chartColors,
  colorOf,
  exactFormat,
  linePath,
  readValue,
  round,
  valueRuns,
  xPercent,
  yPercent,
} from "../../lib/chart-utils.js";

/** The words of `summary`, with places in braces. */
export interface SparklineText extends ChartSummaryText {
  /** Of wins and losses. Places: {above}, {below}, {zero}. Default "{above} above zero, {below} below, {zero} at zero". */
  winLoss: string;
}

export interface SparklineOwnProps {
  /** The values, oldest first. `null` leaves a gap. */
  data: readonly (number | null)[];
  /** Accessible name: with it, or with aria-label or aria-labelledby, an image of that name. Without one, hidden as decoration. */
  label?: string | undefined;
  /** Without another name, names it by its data: "From 12 to 31, highest 40". Default false. */
  summary?: boolean | undefined;
  /** The words of that name, in another language. */
  text?: Partial<SparklineText> | undefined;
  /** How that name writes its numbers. */
  format?: Intl.NumberFormatOptions | undefined;
  /** Default "en-US", like its words. */
  locale?: Intl.LocalesArgument | undefined;
  /**
   * A line, steps for a value that holds until the next, bars from zero, or bars of one length above zero and below it.
   * Default "line".
   */
  variant?: "line" | "step" | "bar" | "win-loss" | undefined;
  /** Which values stand out: the latest, the highest and the lowest, or none. Default "last". */
  mark?: "last" | "extremes" | "none" | undefined;
  /** The normal range, shaded. */
  band?: { from: number; to: number } | undefined;
  /** A dashed line at this value. */
  target?: number | undefined;
  /** The ends of the scale, for several sparklines on one. Default the lowest and the highest value. */
  min?: number | undefined;
  max?: number | undefined;
  /** Fills a soft glow under the line. Default false. */
  area?: boolean | undefined;
  /** Any CSS colour. Default the first chart colour. */
  color?: string | undefined;
  /** "sign" colours each bar by whether it is above zero, and a line by whether it rose. Default "series". */
  tone?: "series" | "sign" | undefined;
  /** 4, 6 or 10rem wide. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
}

export type SparklineProps = SparklineOwnProps & Omit<PartProps<"span">, "children">;

const sizes = {
  sm: "h-(--glowyx-sparkline-height,--spacing(5)) w-(--glowyx-sparkline-width,--spacing(16))",
  md: "h-(--glowyx-sparkline-height,--spacing(8)) w-(--glowyx-sparkline-width,--spacing(24))",
  lg: "h-(--glowyx-sparkline-height,--spacing(12)) w-(--glowyx-sparkline-width,--spacing(40))",
} as const;
/** As many bars as have two pixels each and one between them. */
const mostBars = { sm: 20, md: 30, lg: 60 } as const;

const english = {
  change: "From {first} to {last}, highest {highest}",
  same: "{value} throughout",
  one: "{value}",
  none: "No data",
  missing: "",
  winLoss: "{above} above zero, {below} below, {zero} at zero",
};

/** Joins neighbours by their mean until there are no more than `most`. */
function joinNeighbours(
  values: readonly (number | null)[],
  most: number,
): readonly (number | null)[] {
  if (values.length <= most) return values;
  return Array.from({ length: most }, (_, i) => {
    const from = Math.floor((i * values.length) / most);
    const some = values
      .slice(from, Math.floor(((i + 1) * values.length) / most))
      .filter((value) => value !== null);
    return some.length > 0 ? some.reduce((sum, value) => sum + value, 0) / some.length : null;
  });
}

const signOf = (value: number) =>
  toneStyle(value > 0 ? "up" : value < 0 ? "down" : "neutral").color;

/** The shape of a trend, small enough to sit beside a number. It runs from the lowest value to the highest, not from zero. */
export const Sparkline = forwardRef<HTMLElement, SparklineProps>(function Sparkline(
  {
    data,
    label,
    summary = false,
    text,
    format,
    locale = "en-US",
    variant = "line",
    mark = "last",
    band,
    target,
    min,
    max,
    area = false,
    color = chartColors[0],
    tone = "series",
    size = "md",
    ...props
  },
  ref,
) {
  const gradientId = `${useId()}-area`;
  const wins = variant === "win-loss";
  const bars = wins || variant === "bar";
  // `Array.from` visits an array's holes too, so they are missing values like any other.
  const given = Array.from(data, (_, index) => readValue(data, String(index)));
  // A win and a loss have no mean: together they would be a draw that never was.
  const drawn = bars && !wins ? joinNeighbours(given, mostBars[size]) : given;
  const runs = valueRuns(drawn);
  const values = runs.flatMap((run) => run.values);

  // Wins and losses have no scale, and so no range on it.
  const range = wins ? undefined : band;
  const goal = wins ? undefined : target;
  const reached = [
    ...values,
    ...(range ? [range.from, range.to] : []),
    ...(goal == null ? [] : [goal]),
  ];
  // A bar is a length, so its scale always has zero.
  const zero = bars ? 0 : undefined;
  const lo = Math.min(min ?? Math.min(...reached), zero ?? Number.POSITIVE_INFINITY);
  const hi = Math.max(max ?? Math.max(...reached), zero ?? Number.NEGATIVE_INFINITY);
  // Averages of equal values differ in their last digits: that is rounding, not a change to draw.
  const flat = hi - lo <= Math.max(Math.abs(lo), Math.abs(hi)) * 1e-9;
  // Equal values have no range to spread over, so they run at mid-height.
  const place = (value: number) => (flat ? 50 : round(yPercent(value, lo, hi)));
  /** What can't be cut at the edge stops there. */
  const within = (y: number) => Math.min(100, Math.max(0, y));
  const cut = values.some((value) => within(place(value)) !== place(value));

  const lines = runs.map((run) =>
    run.values.map((value, k) => ({
      x: round(xPercent(run.start + k, data.length, "point")),
      y: place(value),
      value,
    })),
  );
  const points = lines.flat();
  const latest = points.at(-1);
  const by = (better: (a: number, b: number) => boolean) =>
    points.reduce<(typeof points)[number] | undefined>(
      (best, point) => (best && !better(point.value, best.value) ? best : point),
      undefined,
    );
  const marked =
    mark === "last"
      ? [latest]
      : mark === "extremes"
        ? [by((a, b) => a > b), by((a, b) => a < b)]
        : [];
  const dots = bars ? [] : [...new Set(marked)].filter((point) => point !== undefined);
  // No line reaches a value alone between gaps, so it is a point. The latest value has the dot.
  const alone = bars
    ? []
    : lines.flatMap(([point, ...more]) =>
        point && more.length === 0 && !dots.includes(point) ? [point] : [],
      );

  const curve = variant === "step" ? "linear" : "smooth";
  const joined = (bars ? [] : lines)
    .filter((run) => run.length > 1)
    .map((run) =>
      variant === "step"
        ? run.flatMap((point, i) => {
            const before = run[i - 1];
            return before ? [{ x: point.x, y: before.y }, point] : [point];
          })
        : run,
    );
  const line = joined.map((run) => linePath(run, curve)).join("");
  const glow = area ? joined.map((run) => areaPath(run, curve, 100)).join("") : "";
  const lineColor =
    tone === "sign" ? signOf((latest?.value ?? 0) - (points[0]?.value ?? 0)) : color;
  const colorStyle = colorOf(lineColor);

  // One path for the bars of each look, so a column of fifty sparklines stays light.
  const looks = new Map<string, { color: string; faint: boolean; hollow: boolean; d: string }>();
  if (bars) {
    const width = Math.min(8, 72 / drawn.length);
    const count = drawn.length;
    const ground = within(flat ? 100 : place(0));
    let k = 0;
    drawn.forEach((value, i) => {
      if (value === null) return;
      const point = points[k++];
      const faint = mark !== "none" && !marked.includes(point);
      const hollow = wins && value < 0;
      const own = tone === "sign" ? signOf(value) : color;
      // One of zero is a short line, where the others begin.
      let from = ground;
      let to = within(place(value));
      if (wins) [from, to] = value > 0 ? [0, 45] : value < 0 ? [55, 100] : [48, 52];
      else if (Math.abs(to - from) < 3) [from, to] = [ground, ground + (value < 0 ? 3 : -3)];
      const x = xPercent(i, count, "band") - width / 2;
      const key = `${own} ${faint} ${hollow}`;
      const look = looks.get(key) ?? { color: own, faint, hollow, d: "" };
      look.d += `M${round(x)} ${round(from)}h${round(width)}V${round(to)}h${round(-width)}Z`;
      looks.set(key, look);
    });
  }

  const words = { ...english, ...text };
  const summed = () => {
    if (!wins || values.length === 0) {
      return summarizeSeries(
        given.map((_, i) => String(i + 1)),
        [{ label: "" }],
        [given],
        { formatValue: exactFormat(given, locale, format).format, text: words },
      );
    }
    const count = (sign: number) =>
      given.filter((value) => value !== null && Math.sign(value) === sign).length;
    return fillTemplate(words.winLoss, { above: count(1), below: count(-1), zero: count(0) });
  };
  // A caller can also name it the way any element is named. Hidden, it would lose that name.
  const other = props["aria-label"] || props["aria-labelledby"];
  const name = label || (summary && !other ? summed() : label);
  const named = name || other;

  return usePart(
    "span",
    "sparkline",
    `relative inline-block ${sizes[size]} shrink-0 align-middle`,
    {
      ...props,
      children: (
        // Inset by the dot's radius, so the dot stays inside the sparkline at any size. The dot and
        // the points are backgrounds, which browsers leave out of print unless told to keep them.
        <span data-slot="sparkline-plot" className="absolute inset-0.75 [print-color-adjust:exact]">
          <svg
            data-slot="sparkline-svg"
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className={`absolute inset-0 size-full ${cut ? "overflow-hidden" : "overflow-visible"}`}
          >
            {range ? (
              <path
                data-slot="sparkline-band"
                d={`M0 ${within(place(range.to))}H100V${within(place(range.from))}H0Z`}
                className="fill-foreground/6 [vector-effect:non-scaling-stroke] forced-colors:fill-none forced-colors:stroke-[GrayText]"
              />
            ) : null}
            {glow ? (
              <>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" style={{ stopColor: lineColor, stopOpacity: 0.24 }} />
                  <stop offset="1" style={{ stopColor: lineColor, stopOpacity: 0 }} />
                </linearGradient>
                <path data-slot="sparkline-area" d={glow} fill={`url(#${gradientId})`} />
              </>
            ) : null}
            {goal == null ? null : (
              <path
                data-slot="sparkline-target"
                d={`M0 ${place(goal)}H100`}
                strokeDasharray="3 2"
                className="fill-none stroke-muted-foreground [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]"
              />
            )}
            {[...looks].map(([key, look]) => (
              <path
                key={key}
                data-slot="sparkline-bars"
                data-marked={look.faint ? undefined : ""}
                d={look.d}
                opacity={look.faint ? 0.45 : undefined}
                className={
                  look.hollow
                    ? "fill-none stroke-(--chart-color) [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]"
                    : "fill-(--chart-color) forced-colors:fill-[CanvasText]"
                }
                style={colorOf(look.color)}
              />
            ))}
            {line ? (
              <path
                data-slot="sparkline-line"
                d={line}
                className="fill-none stroke-[1.5] stroke-(--chart-color) [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]"
                style={colorStyle}
              />
            ) : null}
          </svg>
          {alone.map((point) => (
            <span
              key={point.x}
              data-slot="sparkline-point"
              className="absolute size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) forced-colors:bg-[CanvasText]"
              style={{ ...colorStyle, left: `${point.x}%`, top: `${within(point.y)}%` }}
            />
          ))}
          {dots.map((dot) => (
            <span
              key={dot.x}
              data-slot="sparkline-dot"
              className="absolute size-(--glowyx-sparkline-dot-size,--spacing(1.5)) -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) ring-2 ring-card forced-colors:bg-[CanvasText]"
              style={{ ...colorStyle, left: `${dot.x}%`, top: `${within(dot.y)}%` }}
            />
          ))}
        </span>
      ),
    },
    ref,
    named
      ? { role: "img", "aria-label": name, suppressHydrationWarning: true }
      : { "aria-hidden": "true" },
  );
});
