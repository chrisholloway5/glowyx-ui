import { type ChartScale, type ValueScaleKind, valueScale } from "./chart-scales.js";
import { labelledIndices, serverStride, tickFormat, tickTexts } from "./chart-utils.js";

/**
 * The texts of a value axis. Even steps share the digits that the step takes; on an axis of powers each tick has its
 * own, or 0.001 would make 10 read "10.000".
 */
export function axisTexts(
  ticks: readonly number[],
  kind: ValueScaleKind,
  locale: Intl.LocalesArgument,
  format?: Intl.NumberFormatOptions,
  axisFormat?: Intl.NumberFormatOptions,
): string[] {
  if (kind === "linear" && ticks.length > 1) return tickTexts(ticks, locale, format, axisFormat);
  return ticks.map((tick) =>
    tickFormat(Math.abs(tick) || 1, locale, format, axisFormat).format(tick),
  );
}

/** Chinese, Japanese and Korean characters, and full-width punctuation: each is about as wide as two digits. */
const fullWidth =
  /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/g;

/** The width of the longest text in `ch`, which is a digit's width. */
export function longestText(texts: readonly string[]): number {
  return texts.reduce(
    (most, text) => Math.max(most, text.length + (text.match(fullWidth)?.length ?? 0)),
    0,
  );
}

/** The next of 1, 2, 2.5 or 5 × 10ⁿ. */
function roundStep(least: number): number {
  if (!(least > 0)) return 0;
  const power = Math.floor(Math.log10(least));
  return (
    [1, 2, 2.5, 5, 10]
      .map((size) => Number(`${size}e${power}`))
      .find((s) => s >= least * (1 - 1e-9)) ?? Number(`1e${power + 1}`)
  );
}

const reachOf = (values: readonly (number | null)[]) => {
  let low = 0;
  let high = 0;
  for (const value of values) {
    if (value === null || !Number.isFinite(value)) continue;
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  return low === high ? { low: 0, high: 1 } : { low, high };
};

/**
 * Two even axes with their zero on one line and the same gridlines, so that neither can be read against the other's.
 * Of the ways to share the lines out above and below zero it takes the one that wastes the least room.
 */
export function alignedScales(
  first: readonly (number | null)[],
  second: readonly (number | null)[],
  ticks: number,
): [ChartScale, ChartScale] {
  const ends = [reachOf(first), reachOf(second)] as const;
  let best = { fill: -1, below: 0, above: ticks, steps: [1, 1] as [number, number] };
  for (let below = 0; below <= ticks + 1; below++) {
    for (let above = 0; above <= ticks + 1; above++) {
      const lines = below + above;
      if (lines < 2 || lines > ticks + 2) continue;
      if (ends.some(({ low, high }) => (low < 0 && !below) || (high > 0 && !above))) continue;
      const steps = ends.map(({ low, high }) =>
        roundStep(Math.max(above ? high / above : 0, below ? -low / below : 0)),
      ) as [number, number];
      const fill = ends.reduce(
        (part, { low, high }, i) => part * ((high - low) / (lines * (steps[i] as number))),
        1,
      );
      if (fill > best.fill + 1e-9) best = { fill, below, above, steps };
    }
  }
  const { below, above, steps } = best;
  return steps.map((step) =>
    valueScale([], { min: -below * step, max: above * step, ticks: below + above }),
  ) as [ChartScale, ChartScale];
}

/** Pixels between two labels. */
const GAP = 8;

/**
 * Which labels of an axis show when each is as wide as `widths` says: every one, every second and so on, counted back
 * from the last, until none comes near another. Each stands centred on its place, but inside the axis. The last always
 * shows. `null` while the axis has no width.
 */
export function fitLabels(
  places: readonly number[],
  widths: readonly number[],
  axis: number,
): number[] | null {
  if (!(axis > 0)) return null;
  const count = places.length;
  const left = (i: number) => {
    const width = widths[i] as number;
    return Math.max(0, Math.min(axis - width, ((places[i] as number) / 100) * axis - width / 2));
  };
  for (let stride = 1; stride < count; stride++) {
    const shown = labelledIndices(count, stride);
    const clear = shown.every((i, n) => {
      const before = shown[n - 1];
      return before === undefined || left(i) - left(before) - (widths[before] as number) >= GAP;
    });
    if (clear) return shown;
  }
  return count > 0 ? [count - 1] : [];
}

/** Which labels show before a browser has measured them: six at most. */
export function firstLabels(count: number): number[] {
  return labelledIndices(count, serverStride(count));
}

/** The share of the axis in percent that each shown label may take without touching the next one. */
export function labelRoom(places: readonly number[], shown: readonly number[]): number {
  let least = Number.POSITIVE_INFINITY;
  for (let n = 1; n < shown.length; n++) {
    const from = places[shown[n - 1] as number] as number;
    least = Math.min(least, (places[shown[n] as number] as number) - from);
  }
  // The first and the last stop at the axis's edges, so an end label and half of the next share one gap.
  return least === Number.POSITIVE_INFINITY ? 100 : Math.min(50, least / 1.5);
}

/**
 * How far to move a label that starts at `at` percent of a box `width` wide: back by half its own width, or by what keeps
 * it inside.
 */
export function centredInside(at: number, width = "100cqi"): string {
  const part = Math.round(at * 100) / 10_000;
  return `max(${width} * ${-part}, min(-50%, ${width} * ${Math.round((1 - part) * 10_000) / 10_000} - 100%))`;
}

/** The height in rem of what stands below a plot, with the gap above it. 0 without anything. */
export function footHeight({
  labels = "auto",
  angle = 0,
  icons = false,
  majors = false,
  groups = false,
  title = false,
}: {
  labels?: "auto" | "ends" | "all" | "none" | undefined;
  angle?: 0 | 45 | undefined;
  icons?: boolean | undefined;
  /** Whether days or years stand below the labels of a time axis. */
  majors?: boolean | undefined;
  groups?: boolean | undefined;
  title?: boolean | undefined;
}): number {
  const line = angle === 45 ? 3.5 : labels === "all" ? 2 : 1;
  const names = labels === "none" ? 0 : line + (icons ? 1.25 : 0) + (majors ? 1 : 0);
  const height = names + (groups ? 1.25 : 0) + (title ? 1 : 0);
  return height > 0 ? height + 0.5 : 0;
}
