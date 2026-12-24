import type { ValueScaleKind } from "./chart-scales.js";
import {
  formatTime,
  readTime,
  type TimeUnit,
  type TimeValue,
  timeTickTexts,
  timeUnit,
} from "./chart-time.js";
import { exactFormat, readValue } from "./chart-utils.js";

// What Range Bar Chart works out before it draws.

type Values = readonly (number | null)[];

/** The fields of one range. */
export interface RangeFields {
  low: string;
  high: string;
  marker?: { key: string } | undefined;
}

/** One range, with a value for each row. `low` is never above `high`. */
export interface PlacedRange {
  low: Values;
  high: Values;
  marker: Values;
}

/** Whether both ends are there. */
export const spanOf = ({ low, high }: PlacedRange, row: number): number | null => {
  const [from, to] = [low[row] ?? null, high[row] ?? null];
  return from === null || to === null ? null : to - from;
};

/** The ranges of all rows. An end that comes before the start is taken for it: a bar has no direction. */
export function readRanges(
  data: readonly object[],
  fields: readonly RangeFields[],
  times: boolean,
  timeZone: string,
): PlacedRange[] {
  const read = (row: object, key: string) =>
    times
      ? readTime((row as Record<string, TimeValue | undefined>)[key], timeZone)
      : readValue(row, key);
  return fields.map(({ low, high, marker }) => {
    const ends = data.map((row) => {
      const [from, to] = [read(row, low), read(row, high)];
      return from !== null && to !== null && from > to ? [to, from] : [from, to];
    });
    return {
      low: ends.map(([from]) => from ?? null),
      high: ends.map(([, to]) => to ?? null),
      marker: data.map((row) => (marker ? read(row, marker.key) : null)),
    };
  });
}

export type RangeBarSort = "none" | "low" | "high" | "span";

/** The rows in their order, those without what it goes by last. Equals stay as they were. */
export function sortedRows(range: PlacedRange | undefined, count: number, by: RangeBarSort) {
  const rows = Array.from({ length: count }, (_, row) => row);
  if (by === "none" || !range) return rows;
  const rank = (row: number) => {
    const own = by === "span" ? spanOf(range, row) : (range[by][row] ?? null);
    return own === null ? Number.POSITIVE_INFINITY : by === "low" ? own : -own;
  };
  // Not only a subtraction: two rows without a value would give NaN.
  return rows.sort((a, b) => (rank(a) === rank(b) ? a - b : rank(a) - rank(b)));
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/**
 * Two more values that an axis has to reach, so that the texts at the first and the last end have room. Times are whole
 * hours or days away, or the chart would have to write every time more exactly. Where nothing is below zero the axis
 * doesn't go there. An axis of powers has air of its own.
 */
export function paddedEnds(values: Values, kind: ValueScaleKind, timeZone: string): number[] {
  const known = values.filter((value) => value !== null);
  const low = known.reduce((least, value) => Math.min(least, value), Number.POSITIVE_INFINITY);
  const high = known.reduce((most, value) => Math.max(most, value), Number.NEGATIVE_INFINITY);
  const reach = high - low;
  if (!(reach > 0) || kind === "log" || kind === "symlog") return [];
  if (kind === "linear") {
    const air = 0.12 * reach;
    return [
      low < 0 ? low - air : Math.max(0, low - air),
      high > 0 ? high + air : Math.min(0, high + air),
    ];
  }
  const unit = timeUnit(known, timeZone);
  const step = unit === "minute" || unit === "hour" ? HOUR : unit === "day" ? DAY : 0;
  const steps = step ? Math.round((0.15 * reach) / step) : 0;
  return steps > 0 ? [low - steps * step, high + steps * step] : [];
}

export interface RangeWords {
  /** A value in full, for tooltip, slider and table. */
  write(value: number): string;
  /** A value at the end of its bar: of a time only the hour, or the day. */
  short(value: number): string;
  /** How long a range is: of times in minutes, hours or days. */
  length(span: number): string;
}

/** How the chart writes its values, each with the digits that all of them need. */
export function rangeWords(
  values: Values,
  spans: Values,
  {
    times,
    timeZone,
    locale,
    format,
  }: {
    times: boolean;
    timeZone: string;
    locale: Intl.LocalesArgument;
    format?: Intl.NumberFormatOptions | undefined;
  },
): RangeWords {
  if (times) {
    const unit: TimeUnit = timeUnit(values, timeZone);
    return {
      write: (value) => formatTime(value, unit, locale, timeZone),
      short: (value) => timeTickTexts([value], unit, locale, timeZone)[0]?.text ?? "",
      length: (span) => {
        const [size, name] =
          span >= 2 * DAY ? [DAY, "day"] : span >= HOUR ? [HOUR, "hour"] : [HOUR / 60, "minute"];
        return new Intl.NumberFormat(locale, {
          style: "unit",
          unit: name,
          unitDisplay: "long",
          maximumFractionDigits: 2,
        }).format(span / size);
      },
    };
  }
  const numbers = exactFormat(values, locale, format);
  const lengths = exactFormat([...values, ...spans], locale, format);
  const write = (value: number) => numbers.format(value);
  return { write, short: write, length: (span) => lengths.format(span) };
}
