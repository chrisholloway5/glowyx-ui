import type { DateFieldPart } from "./date-format.js";
import type { DateSegmentParts, DateSegmentRules } from "./date-segments.js";
import { type DurationUnit, formatDuration, parseDuration } from "./duration-format.js";

/**
 * The sums behind Duration Field: a length of time as parts that somebody fills in, or as a text.
 * Lengths are in seconds here. Kept free of "use client" and of React.
 */

type Locale = Intl.LocalesArgument;

/** How many seconds a unit has. A day is 24 hours. */
export const unitSeconds: Record<DurationUnit, number> = {
  day: 86_400,
  hour: 3600,
  minute: 60,
  second: 1,
};

const all = ["day", "hour", "minute", "second"] as const satisfies readonly DurationUnit[];

/**
 * The parts a field shows, the largest first: those that were asked for, or else the hours and what is
 * below them, down to the unit of the value.
 */
export function shownUnits(
  unit: DurationUnit,
  wanted?: readonly DurationUnit[] | undefined,
): readonly DurationUnit[] {
  const shown = all.filter((each) => wanted?.includes(each));
  if (shown.length > 0) return shown;
  const last = all.indexOf(unit);
  return last < 2 ? [unit] : all.slice(1, last + 1);
}

const smallestOf = (shown: readonly DurationUnit[]) => unitSeconds[shown.at(-1) ?? "second"];

/** A length without what is smaller than the last part. */
export const wholeLength = (length: number, shown: readonly DurationUnit[]) =>
  Math.floor(length / smallestOf(shown)) * smallestOf(shown);

/** The seconds of a value: a number of `unit`, or a text such as "PT1H30M". `null` for what is no length. */
export function lengthOf(
  value: number | string | null | undefined,
  unit: DurationUnit,
): number | null {
  if (typeof value === "string") {
    return parseDuration(value, { units: [unit], locale: "en" }).value ?? null;
  }
  if (value === null || value === undefined || !Number.isFinite(value) || value < 0) return null;
  // To the millisecond: a third of an hour is 1199.9999999999998 seconds to a computer.
  return Math.round(value * unitSeconds[unit] * 1000) / 1000;
}

/** What somebody typed, to the smallest part: "1h 30m", "90 min", "1:30". `null` when it is no length. */
export function readLength(
  text: string,
  shown: readonly DurationUnit[],
  locale: Locale,
): number | null {
  const { value } = parseDuration(text, { units: shown, locale });
  const smallest = smallestOf(shown);
  return value === undefined ? null : Math.round(value / smallest) * smallest;
}

/** A length as its parts. */
export function partsOf(length: number, shown: readonly DurationUnit[]): DateSegmentParts {
  const parts: DateSegmentParts = {};
  let rest = length;
  for (const unit of shown) {
    const count = Math.floor(rest / unitSeconds[unit]);
    rest -= count * unitSeconds[unit];
    parts[unit] = count;
  }
  return parts;
}

/** The length that stands in the parts. An empty one counts as zero, unless all of them are. */
export function sumOf(parts: DateSegmentParts, shown: readonly DurationUnit[]): number | null {
  let sum: number | null = null;
  for (const unit of shown) {
    const count = parts[unit];
    if (count !== undefined) sum = (sum ?? 0) + count * unitSeconds[unit];
  }
  return sum;
}

/** The rules that make useDateSegments count a length. Its values are seconds: "5400". */
export function durationRules(
  shown: readonly DurationUnit[],
  locale: Locale,
  max = Number.POSITIVE_INFINITY,
): DateSegmentRules {
  const place = (part: DateFieldPart) => shown.indexOf(part as DurationUnit);
  /** How far a part goes before the next larger one begins. The first ends only with `max`. */
  const endOf = (part: DateFieldPart) => {
    const size = unitSeconds[part as DurationUnit];
    const above = shown[place(part) - 1];
    return above ? unitSeconds[above] / size - 1 : Math.floor(max / size);
  };
  return {
    read: (value) => partsOf(Number(value), shown),
    write: (parts) => {
      const sum = sumOf(parts, shown);
      return sum === null ? null : String(sum);
    },
    // 90 minutes are 1 hour 30, and what was left out is zero.
    settle: (parts) => {
      const sum = sumOf(parts, shown);
      if (sum === null) return parts;
      const settled = partsOf(sum, shown);
      return shown.every((unit) => settled[unit] === parts[unit]) ? parts : settled;
    },
    limits: (part) => [0, endOf(part)],
    // The last part takes any number, as nobody should have to do the sum. From the others the focus
    // moves on when no further digit could fit.
    most: (part) => {
      if (place(part) === shown.length - 1) return 99_999;
      return place(part) === 0 ? endOf(part) : 99;
    },
    start: () => 0,
    say: (part, parts) => {
      const unit = part as DurationUnit;
      return formatDuration(parts[part] ?? 0, { unit, units: [unit], locale });
    },
    parse: (text) => {
      const length = readLength(text, shown, locale);
      return length === null ? null : partsOf(length, shown);
    },
  };
}

/** What Page Up and Page Down go by: a quarter of the unit above, and a week. */
const leaps: Record<DurationUnit, number> = { day: 7, hour: 6, minute: 15, second: 15 };

export interface StepLengthOptions {
  shown: readonly DurationUnit[];
  /** In seconds. */
  step: number;
  min: number;
  max: number;
  /** Page Up and Page Down. */
  leap?: boolean | undefined;
}

/**
 * The length an arrow key goes to in one of the parts. The smaller parts go to the next full step, from
 * 1:10 by quarters to 1:15, and a larger one leaves what is below it alone, from 1:10 to 2:10.
 */
export function stepLength(
  length: number | null,
  unit: DurationUnit,
  by: 1 | -1,
  { shown, step, min, max, leap = false }: StepLengthOptions,
): number {
  const from = wholeLength(length ?? 0, shown);
  const size = unitSeconds[unit];
  const grid = Math.max(step, smallestOf(shown));
  const far = size * (leap ? leaps[unit] : 1);
  let next = from + by * far;
  if (size <= grid) {
    let jump = Math.ceil(far / grid) * grid;
    if (leap && jump === grid) jump *= 4;
    next = (by > 0 ? Math.floor(from / jump) + 1 : Math.ceil(from / jump) - 1) * jump;
  }
  return Math.min(Math.max(next, min), max);
}

const kept = new Map<string, Intl.NumberFormat>();

/** What stands before and behind the number of a unit: "1 hr", but "saa 1" in Swahili. */
export function unitWords(
  unit: DurationUnit,
  count: number,
  locale: Locale,
  unitDisplay: "short" | "long" = "short",
): { before: string; after: string } {
  // What Intl says about a language doesn't change, and asking is slow.
  const key = `${String(locale)} ${unit} ${unitDisplay}`;
  const format =
    kept.get(key) ??
    new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay, useGrouping: false });
  kept.set(key, format);
  // Arabic and Hebrew have a word for "two days" without a number in it, which would say it twice.
  const parts = [count, 5, 100]
    .map((number) => format.formatToParts(number))
    .find((some) => some.some(({ type }) => type === "integer"));
  const at = parts?.findIndex(({ type }) => type === "integer") ?? 0;
  const join = (some: Intl.NumberFormatPart[] = []) => some.map(({ value }) => value).join("");
  return { before: join(parts?.slice(0, at)).trim(), after: join(parts?.slice(at + 1)).trim() };
}

/** The name of a part: "hours". */
export function unitName(unit: DurationUnit, locale: Locale): string {
  const { before, after } = unitWords(unit, 100, locale, "long");
  return after || before;
}

/** Whether a letter stands for the unit, such as the h of "1h30". */
export const isUnitLetter = (letter: string, unit: DurationUnit, locale: Locale) =>
  parseDuration(`1${letter}`, { unit, units: [unit], locale }).value === 1;

/** The same length twice, as somebody could type it: "1h 30m" and "90 min". */
export function lengthExamples(
  shown: readonly DurationUnit[],
  locale: Locale,
): readonly [string, string] {
  const first = shown[0] ?? "minute";
  const length = unitSeconds[first] * (shown.length > 1 ? 1.5 : 2);
  const smaller = all[all.indexOf(first) + 1] ?? first;
  return [
    formatDuration(length, { units: shown, style: "narrow", locale }),
    formatDuration(length, { units: [smaller], style: "short", locale }),
  ];
}
