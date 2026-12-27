/**
 * The sums of Usual Range Chart: each day of one year beside the same day of the years before it. Days are texts
 * such as "2026-05-03", so no time zone moves them.
 */
import { percentile } from "./chart-stats.js";
import { isPlainDate } from "./date-utils.js";

export interface UsualRangePoint {
  /** A day, such as "2026-05-03". */
  date: string;
  value: number | null;
}

export interface UsualRangeOptions {
  /** The year that is compared: the one that it begins in. Default the latest with a value. */
  year?: number | undefined;
  /** The years that make the usual range. Default all before `year`. */
  history?: readonly number[] | undefined;
  /** The shares of the years below the lower and the upper edge of the usual range. Default [0.1, 0.9]. */
  band?: readonly [number, number] | undefined;
  /** How many days an average takes: the day and those before it. 1 is none. Default 7. */
  smooth?: number | undefined;
  /** The month and day that a year begins, such as "07-01". Default "01-01". */
  yearStart?: string | undefined;
}

export interface UsualRangeDay {
  /** The day in the year that is compared. 29 February is part of the 28th. */
  day: string;
  now: number | null;
  /** The edges and the middle of the usual range. Null with fewer than five years. */
  low: number | null;
  middle: number | null;
  high: number | null;
  /** The lowest and highest of the years before. */
  min: number | null;
  max: number | null;
  /** How many years before have this day. */
  years: number;
  /** How many of them were lower than `now`, and how many higher. Null without a `now`. */
  rank: number | null;
  above: number | null;
}

/** The fewest years that make a usual range. */
export const USUAL_YEARS = 5;

const DAY_OF = /^\d\d-\d\d$/;
/** On which day of a year of 365 days each month begins. */
const MONTHS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

/** The number of a day when every year has 365 of them: 29 February has that of the 28th. */
function numberOf(date: string): number {
  const [year, month, day] = date.split("-").map(Number) as [number, number, number];
  return year * 365 + (MONTHS[month - 1] as number) + (month === 2 ? Math.min(day, 28) : day) - 1;
}

/** The day with this number, as text. */
function dateOf(number: number): string {
  const year = Math.floor(number / 365);
  const rest = number - year * 365;
  const month = MONTHS.filter((first) => first <= rest).length;
  const day = rest - (MONTHS[month - 1] as number) + 1;
  return [
    String(year).padStart(4, "0"),
    ...[month, day].map((n) => String(n).padStart(2, "0")),
  ].join("-");
}

/** Without the dust of binary fractions, which would tell seven times 0.1 from four times 0.1. */
const tidy = (value: number) => Number(value.toPrecision(12));
const mean = (values: readonly number[]) =>
  tidy(values.reduce((sum, value) => sum + value, 0) / values.length);

/** Each day that has values, by its number: the mean of its rows. */
function byDay(data: readonly UsualRangePoint[]): Map<number, number> {
  const rows = new Map<number, number[]>();
  for (const { date, value } of data) {
    if (!isPlainDate(date) || typeof value !== "number" || !Number.isFinite(value)) continue;
    const day = numberOf(date);
    const own = rows.get(day);
    if (own) own.push(value);
    else rows.set(day, [value]);
  }
  return new Map([...rows].map(([day, values]) => [day, mean(values)]));
}

/** The average of a day and of those before it, `length` in all. A day without a value stays without one. */
function averaged(days: Map<number, number>, day: number, length: number): number | null {
  if (!days.has(day)) return null;
  const values: number[] = [];
  for (let at = day; at > day - length; at--) {
    const value = days.get(at);
    if (value !== undefined) values.push(value);
  }
  return mean(values);
}

/** Each day of a year with the usual range of the years before it. Empty without a value. */
export function usualRange(
  data: readonly UsualRangePoint[],
  { year, history, band = [0.1, 0.9], smooth = 7, yearStart = "01-01" }: UsualRangeOptions = {},
): UsualRangeDay[] {
  const days = byDay(data);
  const known = DAY_OF.test(yearStart) && isPlainDate(`2001-${yearStart}`);
  // From New Year to the first day of a year.
  const start = numberOf(`0000-${known ? yearStart : "01-01"}`);
  const seasons = new Set([...days.keys()].map((day) => Math.floor((day - start) / 365)));
  if (year === undefined && !seasons.size) return [];
  const latest = year ?? Math.max(...seasons);
  const before = [...new Set(history ?? seasons)].filter(
    (one) => one !== latest && (history || one < latest),
  );
  const [under, over] = [Math.min(...band), Math.max(...band)];
  const length = Math.max(1, Math.floor(smooth) || 1);
  return Array.from({ length: 365 }, (_, i) => {
    const on = (season: number) => season * 365 + start + i;
    const values = before.flatMap((season) => averaged(days, on(season), length) ?? []);
    const now = averaged(days, on(latest), length);
    const years = values.length;
    const at = (share: number) =>
      years < USUAL_YEARS ? null : tidy(percentile(values, share * 100) as number);
    return {
      day: dateOf(on(latest)),
      now,
      low: at(under),
      middle: at(0.5),
      high: at(over),
      min: years ? Math.min(...values) : null,
      max: years ? Math.max(...values) : null,
      years,
      rank: now === null ? null : values.filter((value) => value < now).length,
      above: now === null ? null : values.filter((value) => value > now).length,
    };
  });
}

/** On which side of the usual range a day of this year is. Null without a value or without a range. */
export function usualSide({ now, low, high }: UsualRangeDay): UsualStanding["side"] {
  if (now === null || low === null || high === null) return null;
  return now < low ? "below" : now > high ? "above" : "inside";
}

/** Where this year stands at its latest day with a value. */
export interface UsualStanding {
  /** The latest day with a value. */
  at: string;
  /** Outside the usual range: below it, above it, or inside. Null without a usual range on that day. */
  side: "below" | "above" | "inside" | null;
  /** The first day of the stretch on that side that lasts until `at`, without a gap. */
  since: string;
  years: number;
  rank: number;
  above: number;
}

export function usualStanding(rows: readonly UsualRangeDay[]): UsualStanding | null {
  let last = rows.length - 1;
  while (last >= 0 && rows[last]?.now === null) last--;
  const row = rows[last];
  if (!row) return null;
  const side = usualSide(row);
  let since = last;
  while (since > 0 && usualSide(rows[since - 1] as UsualRangeDay) === side) since--;
  return {
    at: row.day,
    side,
    since: (rows[since] as UsualRangeDay).day,
    years: row.years,
    rank: row.rank as number,
    above: row.above as number,
  };
}
