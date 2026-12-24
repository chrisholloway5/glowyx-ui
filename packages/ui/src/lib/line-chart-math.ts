import type { IndexScaleKind } from "./chart-scales.js";
import { type SummarizeOptions, summarizeSeries } from "./chart-summary.js";
import { formatTime, readTime, type TimeValue, timeUnit } from "./chart-time.js";
import { round, valueFormat } from "./chart-utils.js";

// What Line Chart works out before it draws. Places are in percent of the plot, from the left and from the top.

type Values = readonly (number | null)[];

/** A stretch of the value axis with a meaning. Without `from` it goes down without an end, and without `to` up. */
export interface LineChartZone {
  from?: number | undefined;
  to?: number | undefined;
  tone: "success" | "warning" | "error";
  /** Its name, at the limit in the plot and after each value that lies in it. */
  label: string;
}

/** Where each row stands on the index axis, as a chart's range counts: its number, its time or its own number. */
export function rowPlaces(
  rows: readonly unknown[],
  kind: IndexScaleKind,
  timeZone: string,
): (number | null)[] {
  return rows.map((row, i) => {
    if (kind === "label") return i;
    if (kind === "time") return readTime(row as TimeValue, timeZone);
    const number = typeof row === "string" && row !== "" ? Number(row) : row;
    return typeof number === "number" && Number.isFinite(number) ? number : null;
  });
}

/**
 * What a Chart Frame says about its lines, for only some of them. The rows go by their place, and are called as the axis
 * does it: by `names`, or by their time or number.
 */
export function summarizeLines(
  lines: readonly { label: string; values: Values }[],
  names: readonly string[],
  places: Values,
  kind: IndexScaleKind,
  timeZone: string,
  locale: Intl.LocalesArgument,
  options: SummarizeOptions,
): string {
  const rows = places.flatMap((at, row) => (at === null ? [] : [{ at, row }]));
  rows.sort((a, b) => a.at - b.at);
  const unit = timeUnit(places, timeZone);
  const numbers = valueFormat(locale, { maximumFractionDigits: 6 });
  return summarizeSeries(
    rows.map(({ at, row }) =>
      kind === "label"
        ? (names[row] ?? "")
        : kind === "time"
          ? formatTime(at, unit, locale, timeZone)
          : numbers.format(at),
    ),
    lines,
    lines.map(({ values }) => rows.map(({ row }) => values[row] ?? null)),
    options,
  );
}

/** The rows at `from` and after it. */
export function forecastRows(places: Values, from: number | null): ReadonlySet<number> {
  return new Set(
    places.flatMap((at, row) => (at !== null && from !== null && at >= from ? [row] : [])),
  );
}

/**
 * Each line as the change since its first value in `range`, as a share, or with that value as 100. `bases` are those
 * values, null for a line without any in sight. From 0 there is no change, and none in hundreds from below 0: such a line
 * has no values.
 */
export function rebaseLines(
  lines: readonly Values[],
  places: Values,
  range: readonly [number, number] | null,
  how: "percent" | "index",
): { bases: (number | null)[]; lines: (number | null)[][] } {
  const inSight = places
    .flatMap((at, row) =>
      at !== null && (!range || (at >= range[0] && at <= range[1])) ? [{ at, row }] : [],
    )
    .sort((a, b) => a.at - b.at);
  const bases = lines.map((line) => {
    const first = inSight.find(({ row }) => (line[row] ?? null) !== null);
    return first ? (line[first.row] as number) : null;
  });
  return {
    bases,
    lines: lines.map((line, s) => {
      const base = bases[s] ?? 0;
      const none = base === 0 || (how === "index" && base < 0);
      return line.map((value) => {
        if (value === null || none) return null;
        return how === "index" ? (value / base) * 100 : (value - base) / Math.abs(base);
      });
    }),
  };
}

const lowOf = ({ from }: LineChartZone) => from ?? Number.NEGATIVE_INFINITY;
const highOf = ({ to }: LineChartZone) => to ?? Number.POSITIVE_INFINITY;

/** The zone of a value, its two limits included. Of several the first. */
export const zoneAt = (zones: readonly LineChartZone[], value: number) =>
  zones.find((zone) => value >= lowOf(zone) && value <= highOf(zone));

export interface LineChartBand {
  /** Null between the zones. */
  tone: LineChartZone["tone"] | null;
  /** Null where it goes on beyond the plot. */
  top: number | null;
  bottom: number | null;
}

/** The value axis cut at each limit, which `y` puts in its place. Without zones it is one band. */
export function zoneBands(
  zones: readonly LineChartZone[],
  y: (value: number) => number,
): LineChartBand[] {
  const limits = [...new Set(zones.flatMap((zone) => [lowOf(zone), highOf(zone)]))]
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  // A limit without a place, such as zero on an axis of powers, lies beyond its end.
  const place = (limit: number | undefined) =>
    limit === undefined || !Number.isFinite(y(limit)) ? null : y(limit);
  return [undefined, ...limits].flatMap((low, i) => {
    const high = limits[i];
    if (high !== undefined && place(high) === null) return [];
    const inside =
      low === undefined ? (high ?? 0) - 1 : high === undefined ? low + 1 : (low + high) / 2;
    const [top, bottom] = [place(high), place(low)];
    const tone = zoneAt(zones, inside)?.tone ?? null;
    // An axis with small values on top.
    return [y(1) > y(0) ? { tone, top: bottom, bottom: top } : { tone, top, bottom }];
  });
}

/** Strokes and dots at the plot's edge stay whole. */
const OUT = "-1rem";
/** Pixels that the certain part of a line goes on, so that the dot at its end isn't cut in two. */
const DOT = 4;

/**
 * The CSS clip of a part of the plot: a band, and of it what lies before `split` or, for a forecast, after it. `forecast`
 * is null for a line without one.
 */
export function clipOf(
  { top, bottom }: Pick<LineChartBand, "top" | "bottom">,
  split: number,
  forecast: boolean | null,
): string {
  const from = top === null ? OUT : `${round(top)}%`;
  const to = bottom === null ? OUT : `${round(100 - bottom)}%`;
  const right = forecast === false ? `calc(${round(100 - split)}% - ${DOT}px)` : OUT;
  const left =
    forecast === true && Number.isFinite(split) ? `calc(${round(split)}% + ${DOT}px)` : OUT;
  return `inset(${from} ${right} ${to} ${left})`;
}

/** The CSS clip of the stretches between two values that have missing ones between them. "" without any. */
export function gapClip(
  order: readonly number[],
  values: Values,
  x: (row: number) => number,
): string {
  const corners: string[] = [];
  let last = -1;
  order.forEach((row, i) => {
    if ((values[row] ?? null) === null) return;
    if (last >= 0 && i - last > 1) {
      const [from, to] = [x(order[last] as number), x(row)].map((at) => `${round(at)}%`);
      const [up, down] = [OUT, "calc(100% + 1rem)"];
      // One shape for all of them: the lines that lead from one to the next lie on each other and hold nothing.
      corners.push(`${from} ${up}`, `${from} ${down}`, `${to} ${down}`, `${to} ${up}`);
    }
    last = i;
  });
  return corners.length > 0 ? `polygon(${corners.join(",")})` : "";
}

/** The first of the highest and of the lowest values among `rows`. One when all are the same. */
export function extremesOf(
  rows: readonly number[],
  values: Values,
): { row: number; value: number; highest: boolean }[] {
  let high: { row: number; value: number } | null = null;
  let low: { row: number; value: number } | null = null;
  for (const row of rows) {
    const value = values[row] ?? null;
    if (value === null) continue;
    if (!high || value > high.value) high = { row, value };
    if (!low || value < low.value) low = { row, value };
  }
  if (!high || !low) return [];
  const top = { ...high, highest: true };
  return high.value === low.value ? [top] : [top, { ...low, highest: false }];
}
