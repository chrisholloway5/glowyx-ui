import { addDays, daysBetween, type PlainDate, startOfWeek } from "./date-utils.js";

/**
 * The small sums of a dashboard, where most of them go wrong: a rate from 2% to 3% shown as "+50%",
 * a mean of means, "+Infinity%", shares that add up to 101. All of it is plain numbers, without words
 * or a locale. `null` is "not known": it is left out and never turns into 0.
 *
 * For money, give whole cents (toMinor of Money) and write the result with fromMinor: whole numbers
 * add up exactly, and 19.99 doesn't. A mean, a pace or a forecast falls between two cents: put it
 * through Math.round first, since fromMinor takes whole ones only.
 */

/** A figure, or `null` when it isn't known. */
export type Figure = number | null | undefined;

const isKnown = (value: Figure): value is number =>
  typeof value === "number" && Number.isFinite(value);

/** Takes away what floats leave behind, as in 0.03 - 0.02 = 0.009999999999999998. */
const clean = (value: number) => Number(value.toPrecision(12));

/** To whole numbers, a half away from zero, as Intl writes them. Never minus zero. */
const nearest = (value: number) => Math.sign(value) * Math.round(Math.abs(value)) + 0;

export type Change =
  | { kind: "change"; value: number }
  /** No change, or one so small that it would be shown as 0. */
  | { kind: "same"; value: 0 }
  /** Something where there was 0: no share says how much more that is. */
  | { kind: "new"; value: null }
  /** A figure isn't known, or the one before is below 0, and a share of a loss means nothing. */
  | { kind: "unknown"; value: null };

export interface ChangeOptions {
  /** With how many digits the change is shown, as a percentage or in points. Default 1. */
  digits?: number | undefined;
}

const same: Change = { kind: "same", value: 0 };
const unknown: Change = { kind: "unknown", value: null };

const showsAsZero = (shown: number, digits: number) =>
  nearest(clean(shown * Number(`1e${digits}`))) === 0;

/** The change of an amount, as a share of what it was: 0.12 for 12% more. For rates take changeInPoints. */
export function changeOf(now: Figure, before: Figure, options: ChangeOptions = {}): Change {
  if (!isKnown(now) || !isKnown(before)) return unknown;
  if (now === before) return same;
  if (before === 0) return { kind: "new", value: null };
  if (before < 0) return unknown;
  const value = clean((now - before) / before);
  return showsAsZero(value * 100, options.digits ?? 1) ? same : { kind: "change", value };
}

/** The change of a rate in points: from 0.02 to 0.03 is 1. A rate that was 0 changes like any other. */
export function changeInPoints(now: Figure, before: Figure, options: ChangeOptions = {}): Change {
  if (!isKnown(now) || !isKnown(before)) return unknown;
  const value = clean((now - before) * 100);
  return showsAsZero(value, options.digits ?? 1) ? same : { kind: "change", value };
}

export interface RatioOptions {
  /** The answer for a whole of 0. Default `null`: 0 of 0 visitors is no rate. */
  empty?: number | null | undefined;
}

/** `part` divided by `whole`: 3 of 4 is 0.75. */
export function ratio(part: Figure, whole: Figure, options: RatioOptions = {}): number | null {
  if (!isKnown(part) || !isKnown(whole)) return null;
  return whole === 0 ? (options.empty ?? null) : part / whole;
}

/**
 * The mean in which each row counts for as much as its weight: ten branches' rates weighted by their
 * visitors are the rate of all visitors. A row without its value or its weight is left out. `null`
 * when nothing is left.
 */
export function weightedMean<Row>(
  rows: readonly Row[],
  value: (row: Row) => Figure,
  weight: (row: Row) => Figure,
): number | null {
  let sum = 0;
  let weights = 0;
  for (const row of rows) {
    const [figure, by] = [value(row), weight(row)];
    if (!isKnown(figure) || !isKnown(by)) continue;
    sum += figure * by;
    weights += by;
  }
  return ratio(sum, weights);
}

/**
 * The sum of what is known, and how many rows are `missing` from it: say so beside the total. `sum`
 * is `null` when there are rows and none is known.
 */
export function sumBy<Row>(
  rows: readonly Row[],
  value: (row: Row) => Figure,
): { sum: number | null; missing: number } {
  const known = rows.map(value).filter(isKnown);
  const missing = rows.length - known.length;
  if (missing > 0 && known.length === 0) return { sum: null, missing };
  return { sum: known.reduce((sum, figure) => sum + figure, 0), missing };
}

/** The value that `p` per cent lie below, `p` from 0 to 100, read between two when it falls there. */
export function percentile(values: readonly Figure[], p: number): number | null {
  if (!(p >= 0 && p <= 100)) throw new RangeError(`A percentile is from 0 to 100, not ${p}`);
  const sorted = values.filter(isKnown).sort((a, b) => a - b);
  const place = ((sorted.length - 1) * p) / 100;
  const below = sorted[Math.floor(place)];
  const above = sorted[Math.ceil(place)];
  if (below === undefined || above === undefined) return null;
  return below + (above - below) * (place - Math.floor(place));
}

/** The one in the middle: half are below it. */
export function median(values: readonly Figure[]): number | null {
  return percentile(values, 50);
}

/** A period from its first day to its last. */
export interface Period {
  start: PlainDate;
  end: PlainDate;
}

/** What each day of the week counts for, Sunday first: `[0, 1, 1, 1, 1, 1, 0]` for Monday to Friday. */
export type WeekdayShares = readonly [number, number, number, number, number, number, number];

/** 0 for a Sunday, 6 for a Saturday. */
const weekdayOf = (date: PlainDate) => daysBetween(startOfWeek(date, 0), date);

/**
 * How much of a period is over at the end of `day`, from 0 to 1. While today is still running, give
 * yesterday. With `weekdayShares` it counts working days.
 */
export function elapsedShare(
  day: PlainDate,
  period: Period,
  weekdayShares?: WeekdayShares,
): number {
  const total = daysBetween(period.start, period.end) + 1;
  if (total < 1) throw new RangeError(`The period ends on ${period.end}, before it starts`);
  const over = Math.min(Math.max(daysBetween(period.start, day) + 1, 0), total);
  const first = weekdayOf(period.start);
  const weigh = (days: number) => {
    let sum = 0;
    for (let i = 0; i < days; i++) sum += weekdayShares?.[(first + i) % 7] ?? 1;
    return sum;
  };
  const all = weigh(total);
  // A period of closed days only has no working day to count.
  return all > 0 ? weigh(over) / all : over / total;
}

export interface Pace {
  /** What should be there by now. */
  expected: number;
  /** How much more there is, below 0 for less. */
  difference: number;
  /** It speaks of the number alone: with costs, "ahead" is the bad news. */
  state: "ahead" | "on-pace" | "behind";
}

export interface PaceOptions {
  /** How far off still counts as on pace, as a share of the target. Default 0.02. */
  tolerance?: number | undefined;
}

/** How a figure stands against a target of which the share `elapsed` (from elapsedShare) is due. */
export function paceOf(
  value: Figure,
  target: Figure,
  elapsed: number,
  options: PaceOptions = {},
): Pace | null {
  if (!isKnown(value) || !isKnown(target)) return null;
  const expected = clean(target * elapsed);
  const difference = clean(value - expected);
  const isOn = Math.abs(difference) <= clean(Math.abs(target) * (options.tolerance ?? 0.02));
  return { expected, difference, state: isOn ? "on-pace" : difference > 0 ? "ahead" : "behind" };
}

export interface ProjectOptions {
  /** The last day of the period. It starts with the earliest row. */
  until: PlainDate;
  /** "mean" goes on at the mean of a day, "weekday" at that of each day of the week. Default "mean". */
  by?: "mean" | "weekday" | undefined;
}

/** A total that isn't there yet. */
export interface Projection {
  low: number;
  middle: number;
  high: number;
}

const mean = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * How many times its own spread a guess may be off in 8 of 10 cases: 1.28 for many days, 3 for two.
 * A spread that is itself read from a few days is often too small (Student's t, by its series).
 */
const reachOf = (freedom: number) =>
  1.2816 + 0.8465 / freedom + 0.573 / freedom ** 2 + 0.26 / freedom ** 3;

/**
 * Where a period will end when it goes on as it began. One row for each day that is over; a day
 * whose figure isn't known is estimated like those to come. Show the range, not the middle alone: if
 * the days differ by chance only, the end is between `low` and `high` in about 8 of 10 cases. It
 * knows nothing of holidays or of growth. `null` before a fifth of the period has gone by.
 */
export function projectTotal(
  rows: readonly { at: PlainDate; value: Figure }[],
  { until, by = "mean" }: ProjectOptions,
): Projection | null {
  const past = rows.filter(({ at }) => at <= until);
  const known = past.flatMap(({ at, value }) => (isKnown(value) ? [{ at, value }] : []));
  // One day says nothing about how much days differ.
  if (known.length < 2) return null;
  const start = past.map(({ at }) => at).sort()[0] ?? until;
  const last = known.map(({ at }) => at).sort()[known.length - 1] ?? start;
  if (elapsedShare(last, { start, end: until }) < 0.2) return null;

  const all = known.map(({ value }) => value);
  const perWeekday = Array.from({ length: 7 }, (_, weekday) =>
    known.filter(({ at }) => weekdayOf(at) === weekday).map(({ value }) => value),
  );
  // A weekday seen once would seem to be sure of itself: until the second, it goes with all the rest.
  const alike = (at: PlainDate) => {
    const own = by === "weekday" ? (perWeekday[weekdayOf(at)] ?? []) : all;
    return own.length > 1 ? own : all;
  };

  const groups = new Set(known.map(({ at }) => alike(at)));
  const squares = known.reduce((sum, { at, value }) => sum + (value - mean(alike(at))) ** 2, 0);
  const freedom = known.length - groups.size;
  const variance = squares / freedom;

  const counted = new Set(known.map(({ at }) => at));
  const ahead = new Map<readonly number[], number>();
  for (let day = start; day <= until; day = addDays(day, 1)) {
    if (!counted.has(day)) ahead.set(alike(day), (ahead.get(alike(day)) ?? 0) + 1);
  }
  const sum = all.reduce((total, value) => total + value, 0);
  let middle = sum;
  let spread = 0;
  for (const [group, days] of ahead) {
    middle += mean(group) * days;
    // The days to come differ, and the mean they are taken from is itself a guess.
    spread += variance * (days + days ** 2 / group.length);
  }
  const reach = reachOf(freedom) * Math.sqrt(spread);
  // What has been counted stays, unless figures can go below 0.
  const least = all.some((value) => value < 0) ? Number.NEGATIVE_INFINITY : sum;
  return {
    low: clean(Math.max(middle - reach, least)),
    middle: clean(middle),
    high: clean(middle + reach),
  };
}

/** For each value the sum of the last `span`, itself included. `null` until there are so many, and over a gap. */
export function rollingSum(values: readonly Figure[], span: number): (number | null)[] {
  if (!Number.isInteger(span) || span < 1) {
    throw new RangeError(`A span is 1, 2, 3 or more values, not ${span}`);
  }
  // Each sum is made anew: adding one and taking one away gathers the errors of floats.
  return values.map((_, i) => {
    const window = values.slice(Math.max(0, i + 1 - span), i + 1).filter(isKnown);
    return window.length === span ? window.reduce((sum, value) => sum + value, 0) : null;
  });
}

/** Whole numbers that add up to the rounded sum: what is left over goes where most was cut off, then to the first. */
function apportion(exact: readonly number[]): number[] {
  // To a millionth, or the noise of floats would split a tie.
  const parts = exact.map((value) => Number(value.toFixed(6)));
  const whole = parts.map(Math.floor);
  const total = nearest(Number(parts.reduce((sum, value) => sum + value, 0).toFixed(6)));
  const left = total - whole.reduce((sum, value) => sum + value, 0);
  const cutOff = parts
    .map((value, index) => ({ index, rest: Number((value - Math.floor(value)).toFixed(6)) }))
    .sort((a, b) => b.rest - a.rest || a.index - b.index);
  for (const { index } of cutOff.slice(0, left)) whole[index] = (whole[index] ?? 0) + 1;
  return whole.map((value) => value + 0);
}

export interface ChangePart {
  key: string;
  before: Figure;
  now: Figure;
}

export interface Contribution {
  key: string;
  /** How much of the change is its own, rounded. `null` when one of its figures isn't known. */
  amount: number | null;
  /**
   * Its part of the whole change, from the figures before they are rounded. More than 1 or below 0
   * where parts pull against each other. `null` when the whole change is 0 once rounded, or a part
   * isn't known.
   */
  share: number | null;
}

export interface ContributionOptions {
  /** How many digits the amounts have after the point. -2 rounds to hundreds. Default 0. */
  round?: number | undefined;
}

/**
 * What each part gave to a change. The amounts are rounded so that they add up to the rounded whole
 * change. A part that is new was 0 before, not `null`.
 */
export function contributionOf(
  parts: readonly ChangePart[],
  { round = 0 }: ContributionOptions = {},
): Contribution[] {
  // Divided by a whole number in both cases: 3 * 0.1 isn't 0.3, and 3 / 10 is.
  const unit = Number(`1e${Math.abs(round)}`);
  const toUnits = (value: number) => (round < 0 ? value / unit : value * unit);
  const fromUnits = (units: number) => (round < 0 ? units * unit : units / unit);

  const changes = parts.map(({ before, now }) =>
    isKnown(before) && isKnown(now) ? toUnits(now - before) : null,
  );
  const units = apportion(changes.map((change) => change ?? 0));
  const hasWhole = units.reduce((sum, value) => sum + value, 0) !== 0 && !changes.includes(null);
  const whole = changes.reduce<number>((sum, change) => sum + (change ?? 0), 0);
  return parts.map(({ key }, i) => {
    const change = changes[i] ?? null;
    return {
      key,
      amount: change === null ? null : fromUnits(units[i] ?? 0),
      share: change !== null && hasWhole ? clean(change / whole) + 0 : null,
    };
  });
}

/**
 * The parts of a whole as percentages that add up to 100: three equal ones are 34, 33 and 33. `null`
 * when there is no whole: all parts are 0, one is below 0, or one isn't known.
 */
export function roundShares(values: readonly Figure[], digits = 0): number[] | null {
  const parts = values.filter(isKnown);
  const total = parts.reduce((sum, value) => sum + value, 0);
  if (parts.length < values.length || total <= 0 || parts.some((value) => value < 0)) return null;
  const unit = Number(`1e${digits}`);
  return apportion(parts.map((value) => (value / total) * 100 * unit)).map((units) => units / unit);
}

export interface SuppressOptions {
  /** Counts under this, but for 0, are hidden. Default 5. */
  below?: number | undefined;
  /** Whether the total of the cells is shown too. Default `true`. */
  total?: boolean | undefined;
}

export interface SuppressedCell {
  /** `null` when it is hidden, or wasn't known. */
  value: number | null;
  hidden: boolean;
}

/**
 * Hides counts so small that people could be recognised. When the total is shown, more cells go, the
 * smallest first, until it no longer gives a hidden one away, so "hidden" doesn't always mean "under
 * 5". The cells are one row or one column with its total: in a table with totals on both sides, the
 * other side can still tell. A total that is small itself has to be hidden by you.
 */
export function suppressSmall(
  cells: readonly Figure[],
  { below = 5, total = true }: SuppressOptions = {},
): SuppressedCell[] {
  const hidden = new Set<number>();
  cells.forEach((cell, i) => {
    if (isKnown(cell) && cell > 0 && cell < below) hidden.add(i);
  });

  /** Whether the hidden cells' sum has one answer only: a single cell, all 1, or all as large as they can be. */
  const givesAway = () => {
    const counts = [...hidden].map((i) => cells[i] ?? 0);
    return (
      counts.length === 1 ||
      counts.every((count) => count === 1) ||
      counts.every((count) => count === below - 1)
    );
  };
  // A 0 comes last: to hide nobody protects nobody, unless there is nothing else.
  const others = cells
    .flatMap((cell, i) => (isKnown(cell) && !hidden.has(i) ? [{ cell, i }] : []))
    .sort((a, b) => Number(a.cell === 0) - Number(b.cell === 0) || a.cell - b.cell);
  while (total && hidden.size > 0 && others.length > 0 && givesAway()) {
    const next = others.shift();
    if (next) hidden.add(next.i);
  }
  return cells.map((cell, i) => ({
    value: isKnown(cell) && !hidden.has(i) ? cell : null,
    hidden: hidden.has(i),
  }));
}
