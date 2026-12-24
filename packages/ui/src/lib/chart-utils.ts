import type { CSSProperties } from "react";

/**
 * The keys of `T` whose values are numbers, `null` or `undefined`: what a series may read. With an index signature,
 * such as `{ month: string; [team: string]: string | number }`, any key will do if its value may be a number.
 */
export type NumericKey<T> = {
  [K in keyof T]-?: T[K] extends number | null | undefined
    ? K
    : string extends K
      ? number extends T[K]
        ? K
        : never
      : never;
}[keyof T] &
  string;

/**
 * The keys of `T` whose values are text or numbers, `null` or `undefined`: what may name a row. A date reads
 * differently in another time zone or language, so the server's page wouldn't match the visitor's: write it as text first.
 */
export type LabelKey<T> = {
  [K in keyof T]-?: T[K] extends string | number | null | undefined ? K : never;
}[keyof T] &
  string;

/** One series: the row key it reads, its name, and an optional colour (any CSS colour). */
export interface ChartSeries<K extends string = string> {
  key: K;
  label: string;
  color?: string | undefined;
}

/** A finite number, or null for null, undefined, a missing field, NaN, ±Infinity and anything not a number. */
export function readValue(row: object, key: string): number | null {
  const value = (row as Record<string, unknown>)[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** A row's name as written, or "" for null, undefined and a missing field. */
export function labelOf(row: object, key: string): string {
  return String((row as Record<string, unknown>)[key] ?? "");
}

const STEPS = [1, 2, 2.5, 5, 10];

/** Three to six ticks at 1, 2, 2.5 or 5 × 10ⁿ, always spanning 0; all-zero data gets 0 to 1. */
export function niceTicks(min: number, max: number): number[] {
  const lo = Math.min(0, min);
  const hi = lo === 0 && max <= 0 ? 1 : Math.max(0, max);
  const raw = (hi - lo) / 4;
  const unit = 10 ** Math.floor(Math.log10(raw));
  const step = (STEPS.map((s) => s * unit).find((s) => s >= raw * (1 - 1e-9)) ??
    10 * unit) as number;
  const ticks: number[] = [];
  const last = Math.ceil(hi / step - 1e-9);
  for (let i = Math.floor(lo / step + 1e-9); i <= last; i++) {
    ticks.push(Number((i * step).toPrecision(12)));
  }
  return ticks;
}

/** Percent from the top for `value` on a [lo, hi] axis. */
export function yPercent(value: number, lo: number, hi: number): number {
  return ((hi - value) / (hi - lo)) * 100;
}

/** x in percent: points run edge to edge, bands sit at their centres, and a single row sits at 50. */
export function xPercent(index: number, count: number, mode: "point" | "band"): number {
  if (mode === "band") return ((index + 0.5) / count) * 100;
  return count <= 1 ? 50 : (index / (count - 1)) * 100;
}

/** The row nearest a pointer at `fraction` (0–1) across the plot: round for points, floor for bands, clamped. */
export function indexAt(fraction: number, count: number, mode: "point" | "band"): number {
  if (count <= 1) return 0;
  const index = mode === "band" ? Math.floor(fraction * count) : Math.round(fraction * (count - 1));
  return Math.min(count - 1, Math.max(0, index));
}

/** Stretches of consecutive values that aren't missing (`null`, or a hole in the array), each with the index it starts at. */
export function valueRuns(
  values: readonly (number | null)[],
): { start: number; values: number[] }[] {
  const runs: { start: number; values: number[] }[] = [];
  let current: { start: number; values: number[] } | undefined;
  // By index: `forEach` would skip an array's holes, and join the values on either side.
  for (let index = 0; index < values.length; index++) {
    const value = values[index] ?? null;
    if (value === null) {
      current = undefined;
    } else if (current) {
      current.values.push(value);
    } else {
      current = { start: index, values: [value] };
      runs.push(current);
    }
  }
  return runs;
}

export interface Point {
  x: number;
  y: number;
}
export interface CubicSegment {
  from: Point;
  c1: Point;
  c2: Point;
  to: Point;
}

const signOf = (n: number) => (n < 0 ? -1 : 1);

/** Steffen's monotone cubic through every point (d3's monotoneX): each segment's control points stay within its ends. */
export function smoothSegments(points: readonly Point[]): CubicSegment[] {
  const n = points.length;
  if (n < 2) return [];
  const at = (i: number) => points[i] as Point;
  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const h = at(i + 1).x - at(i).x;
    slopes.push(h === 0 ? 0 : (at(i + 1).y - at(i).y) / h);
  }
  const tangents: number[] = new Array(n).fill(0);
  if (n === 2) {
    tangents[0] = slopes[0] as number;
    tangents[1] = slopes[0] as number;
  } else {
    for (let i = 1; i < n - 1; i++) {
      const h0 = at(i).x - at(i - 1).x;
      const h1 = at(i + 1).x - at(i).x;
      const s0 = slopes[i - 1] as number;
      const s1 = slopes[i] as number;
      const p = h0 + h1 === 0 ? 0 : (s0 * h1 + s1 * h0) / (h0 + h1);
      tangents[i] =
        (signOf(s0) + signOf(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0;
    }
    tangents[0] = (3 * (slopes[0] as number) - (tangents[1] as number)) / 2 || 0;
    tangents[n - 1] = (3 * (slopes[n - 2] as number) - (tangents[n - 2] as number)) / 2 || 0;
  }
  return slopes.map((_, i) => {
    const from = at(i);
    const to = at(i + 1);
    const third = (to.x - from.x) / 3;
    return {
      from,
      c1: { x: from.x + third, y: from.y + third * (tangents[i] as number) },
      c2: { x: to.x - third, y: to.y - third * (tangents[i + 1] as number) },
      to,
    };
  });
}

/** A percentage or a length to three decimals, so the markup stays short. */
export function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/** One run as an SVG path: "M…L…" for linear, "M…C…" for smooth. */
export function linePath(points: readonly Point[], curve: "smooth" | "linear"): string {
  const first = points[0];
  if (!first) return "";
  let path = `M${round(first.x)} ${round(first.y)}`;
  if (curve === "smooth") {
    for (const { c1, c2, to } of smoothSegments(points)) {
      path += `C${round(c1.x)} ${round(c1.y)} ${round(c2.x)} ${round(c2.y)} ${round(to.x)} ${round(to.y)}`;
    }
  } else {
    for (const point of points.slice(1)) path += `L${round(point.x)} ${round(point.y)}`;
  }
  return path;
}

/** The same line, closed down to `baseline` (a y in viewBox units) with "Z". */
export function areaPath(
  points: readonly Point[],
  curve: "smooth" | "linear",
  baseline: number,
): string {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return "";
  return `${linePath(points, curve)}L${round(last.x)} ${round(baseline)}L${round(first.x)} ${round(baseline)}Z`;
}

/** Each value's arc on a ring: its dash length and its offset from 12 o'clock, with `gap` after each arc, or half the arc where that is less; one value is a full ring. */
export function ringDashes(
  values: readonly number[],
  circumference: number,
  gap: number,
): { length: number; offset: number }[] {
  if (values.length === 1) return [{ length: circumference, offset: 0 }];
  const total = values.reduce((sum, value) => sum + value, 0);
  let offset = 0;
  return values.map((value) => {
    const arc = total > 0 ? (value / total) * circumference : 0;
    const dash = { length: Math.max(arc - gap, arc / 2), offset };
    offset += arc;
    return dash;
  });
}

/** Whole percentages that add up to 100 (largest remainder, ties to the earlier); all 0 when the total isn't positive. */
export function shares(values: readonly number[]): number[] {
  const total = values.reduce((sum, value) => sum + value, 0);
  if (!(total > 0)) return values.map(() => 0);
  const exact = values.map((value) => (value / total) * 100);
  const whole = exact.map((value) => Math.floor(value + 1e-9));
  // Rounded once, to billionths, so float noise doesn't split a tie and every pair compares the same way.
  const remainders = exact.map((value, i) =>
    Math.round(Math.max(0, value - (whole[i] as number)) * 1e9),
  );
  let left = 100 - whole.reduce((sum, value) => sum + value, 0);
  const order = remainders
    .map((remainder, index) => ({ remainder, index }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of order) {
    if (left <= 0) break;
    whole[index] = (whole[index] as number) + 1;
    left -= 1;
  }
  return whole;
}

/** The server's stride: Math.max(1, Math.ceil(count / 6)), so at most six labels. */
export function serverStride(count: number): number {
  return Math.max(1, Math.ceil(count / 6));
}

/** The rows labelled at `stride`, counted back from the latest, in ascending order. A stride below 1 counts as 1. */
export function labelledIndices(count: number, stride: number): number[] {
  const step = Math.max(1, stride);
  const indices: number[] = [];
  for (let i = count - 1; i >= 0; i -= step) indices.unshift(i);
  return indices;
}

/** The share of the axis one label may take at `stride` (1 when one label shows). */
export function labelSlot(count: number, stride: number, mode: "point" | "band"): number {
  if (labelledIndices(count, stride).length <= 1) return 1;
  // Labels are centred under their points or bands, but the first and the last stop at the axis's edges. So an end
  // label and half of the next share one gap, and in a band chart the half band beside it too. Two labels alone share
  // the axis.
  const slot = mode === "point" ? stride / (1.5 * (count - 1)) : (stride + 0.5) / (1.5 * count);
  return Math.min(0.5, slot);
}

/** The smallest stride whose labels all fit uncut with `gap` px between them; count when none does; null when the axis has no width. */
export function fitStride(
  widths: readonly number[],
  axisWidth: number,
  mode: "point" | "band",
  gap = 8,
): number | null {
  if (!(axisWidth > 0)) return null;
  const count = widths.length;
  for (let stride = 1; stride < count; stride++) {
    const cap = labelSlot(count, stride, mode) * axisWidth - gap;
    if (labelledIndices(count, stride).every((i) => (widths[i] as number) <= cap)) return stride;
  }
  return Math.max(1, count);
}

export function valueFormat(
  locale: Intl.LocalesArgument,
  format?: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  return new Intl.NumberFormat(locale, format);
}

/** The fraction digits that write every multiple of `step` exactly: 0 for 20, 1 for 2.5, 3 for 0.025. */
function stepDigits(step: number): number {
  // To twelve figures, which drops the float noise of a subtraction. A step has two at most.
  const [figures = "", exponent] = Number(step.toPrecision(12)).toExponential().split("e");
  return Math.max(0, figures.replace(/^\d\.?/, "").length - Number(exponent));
}

/**
 * `format` with as many fraction digits as it takes to tell `values` apart, where the format itself has fewer: 0.0001 to
 * 0.0003 would all read "0", and 0.0015 as a percentage "0%". Values that differ by more keep the format's own digits,
 * and so does a format that names its digits or is compact.
 */
export function exactFormat(
  values: readonly (number | null)[],
  locale: Intl.LocalesArgument,
  format?: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  const plain = valueFormat(locale, format);
  const chosen =
    (format?.notation ?? "standard") !== "standard" ||
    Object.keys(format ?? {}).some((key) => /digits$/i.test(key));
  if (chosen) return plain;
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (const value of values) {
    if (value === null || !Number.isFinite(value)) continue;
    if (value < low) low = value;
    if (value > high) high = value;
  }
  const reach = high - low || Math.abs(high);
  if (!(reach > 0) || !Number.isFinite(reach)) return plain;
  // The step that an axis over them would have.
  const raw = (reach / 4) * (format?.style === "percent" ? 100 : 1);
  const power = Math.floor(Math.log10(raw));
  const step = STEPS.map((size) => Number(`${size}e${power}`)).find((size) => size >= raw) ?? raw;
  const digits = Math.min(20, stepDigits(step));
  return digits > (plain.resolvedOptions().maximumFractionDigits ?? 0)
    ? valueFormat(locale, { ...format, maximumFractionDigits: digits })
    : plain;
}

/**
 * The format of an axis whose ticks are `step` apart: axisFormat as given, or else `format` with the
 * digits that `step` takes, so every tick is exact and no two read alike. Plain numbers and money are
 * compact; a unit or a percentage is written out ("1,500°C", not "1.5K°C"). One digit shows only where
 * it is needed ("$1K", "$1.5K"). From two, every tick has them all ("$0.25", "$0.50").
 */
export function tickFormat(
  step: number,
  locale: Intl.LocalesArgument,
  format?: Intl.NumberFormatOptions,
  axisFormat?: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  // One digit is all that compact thousands and millions ever take. Browsers differ past twenty.
  const digits = stepDigits(format?.style === "percent" ? step * 100 : step);
  const written = format?.style === "percent" || format?.style === "unit";
  return new Intl.NumberFormat(
    locale,
    axisFormat ?? {
      ...format,
      notation: written ? format?.notation : "compact",
      minimumFractionDigits: digits > 1 ? Math.min(20, digits) : 0,
      maximumFractionDigits: Math.min(20, Math.max(1, digits)),
      // These would win over the fraction digits, or refuse them.
      minimumSignificantDigits: undefined,
      maximumSignificantDigits: undefined,
      // Spread, because TypeScript knows the name only from its ES2023 library on.
      ...{ roundingIncrement: undefined },
    },
  );
}

/** An axis's ticks as `tickFormat` writes them, with the step between the first two. */
export function tickTexts(
  ticks: readonly number[],
  locale: Intl.LocalesArgument,
  format?: Intl.NumberFormatOptions,
  axisFormat?: Intl.NumberFormatOptions,
): string[] {
  const step = (ticks[1] as number) - (ticks[0] as number);
  return ticks.map(tickFormat(step, locale, format, axisFormat).format);
}

/** "var(--chart-1, oklch(0.5 0.22 265))" … "var(--chart-5, oklch(0.42 0.14 330))": the light values of the theme. */
export const chartColors = [
  "var(--chart-1, oklch(0.5 0.22 265))",
  "var(--chart-2, oklch(0.59 0.17 38))",
  "var(--chart-3, oklch(0.65 0.13 82))",
  "var(--chart-4, oklch(0.6 0.09 195))",
  "var(--chart-5, oklch(0.42 0.14 330))",
] as const;

export function seriesColor(color: string | undefined, index: number): string {
  return color ?? (chartColors[index % 5] as string);
}

/** The style that gives a mark its colour, which its classes read as --chart-color. */
export const colorOf = (color: string) => ({ "--chart-color": color }) as CSSProperties;

/** stroke-dasharray by series: solid, "6 4", "2 3" (round caps), "12 4", "8 3 2 3". */
export const lineDashes = ["", "6 4", "2 3", "12 4", "8 3 2 3"] as const;

/**
 * Bar fills as whole class strings, read through --chart-color: solid; the colour at 30% inside a 1.5px border; 135°
 * stripes inside the same border. Both lie on the card's colour, so no gridline shows through a bar. Bars and swatches
 * both take them. Forced colours take the colours and the stripes away, so there the palette draws them instead: solid,
 * hollow, striped.
 */
export const barFills = [
  "bg-(--chart-color) forced-colors:bg-[CanvasText]",
  "border-[1.5px] border-(--chart-color) bg-card bg-[linear-gradient(color-mix(in_oklch,var(--chart-color)_30%,transparent)_0_0)]",
  "border-[1.5px] border-(--chart-color) bg-card bg-[repeating-linear-gradient(135deg,var(--chart-color)_0_2px,transparent_2px_6px)] forced-colors:forced-color-adjust-none forced-colors:bg-[Canvas] forced-colors:bg-[repeating-linear-gradient(135deg,CanvasText_0_2px,transparent_2px_6px)]",
] as const;
