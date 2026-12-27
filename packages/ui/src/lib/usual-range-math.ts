/**
 * The sums of Usual Range Chart: each day of one year beside the same day of the years before it. Days are texts
 * such as "2026-05-03", so no time zone moves them.
 */
import { percentile } from "./chart-stats.js";
import { addDays, isPlainDate } from "./date-utils.js";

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
  /** How many days an average takes, centred on the day. 1 is none. Default 7. */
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

/** The year that a day belongs to, when years begin on `start`. */
const seasonOf = (date: string, start: string) =>
  Number(date.slice(0, 4)) - (date.slice(5) < start ? 1 : 0);

/** The mean of what is there, or null. */
const mean = (values: readonly number[]) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;

/** Each day of the years that have values: the mean of its rows, 29 February with the 28th. */
function byDay(data: readonly UsualRangePoint[]): Map<string, number> {
  const rows = new Map<string, number[]>();
  for (const { date, value } of data) {
    if (!isPlainDate(date) || typeof value !== "number" || !Number.isFinite(value)) continue;
    const day = date.endsWith("-02-29") ? addDays(date, -1) : date;
    rows.set(day, [...(rows.get(day) ?? []), value]);
  }
  return new Map([...rows].map(([day, values]) => [day, mean(values) as number]));
}

/** The average round a day. A day without a value stays without one. */
function smoothed(days: Map<string, number>, day: string, smooth: number): number | null {
  if (!days.has(day)) return null;
  const length = Math.max(1, Math.floor(smooth) || 1);
  const before = Math.floor((length - 1) / 2);
  const values: number[] = [];
  let at = addDays(day, -before);
  for (let i = 0; i < length; i++) {
    // 29 February is in the 28th already, and takes no place of its own.
    if (at.endsWith("-02-29")) at = addDays(at, 1);
    const value = days.get(at);
    if (value !== undefined) values.push(value);
    at = addDays(at, 1);
  }
  return mean(values);
}

/** The days of a year from `start` on, without 29 February. */
function daysOfYear(year: number, start: string): string[] {
  const pad = String(year).padStart(4, "0");
  const days: string[] = [];
  let day = `${pad}-${start}`;
  for (let i = 0; i < 366 && days.length < 365; i++) {
    if (!day.endsWith("-02-29")) days.push(day);
    day = addDays(day, 1);
  }
  return days;
}

/** Each day of a year with the usual range of the years before it. Empty without a value. */
export function usualRange(
  data: readonly UsualRangePoint[],
  { year, history, band = [0.1, 0.9], smooth = 7, yearStart = "01-01" }: UsualRangeOptions = {},
): UsualRangeDay[] {
  const days = byDay(data);
  const start = DAY_OF.test(yearStart) && isPlainDate(`2001-${yearStart}`) ? yearStart : "01-01";
  const seasons = [...new Set([...days.keys()].map((day) => seasonOf(day, start)))].sort(
    (a, b) => a - b,
  );
  const latest = year ?? seasons[seasons.length - 1];
  if (latest === undefined) return [];
  const before = [...new Set(history ?? seasons)].filter(
    (one) => one !== latest && (history || one < latest),
  );
  const [under, over] = [Math.min(...band), Math.max(...band)];
  return daysOfYear(latest, start).map((day) => {
    const part = day.slice(5);
    const same = (season: number) =>
      `${String(season + (part < start ? 1 : 0)).padStart(4, "0")}-${part}`;
    const values = before.flatMap((season) => smoothed(days, same(season), smooth) ?? []);
    const now = smoothed(days, same(latest), smooth);
    const years = values.length;
    const enough = years >= USUAL_YEARS;
    return {
      day: same(latest),
      now,
      low: enough ? percentile(values, under * 100) : null,
      middle: enough ? percentile(values, 50) : null,
      high: enough ? percentile(values, over * 100) : null,
      min: years ? Math.min(...values) : null,
      max: years ? Math.max(...values) : null,
      years,
      rank: now === null ? null : values.filter((value) => value < now).length,
      above: now === null ? null : values.filter((value) => value > now).length,
    };
  });
}

/** Where this year stands at its latest day with a value. */
export interface UsualStanding {
  /** The latest day with a value. */
  at: string;
  /** Outside the usual range: below it, above it, or inside. Null without a usual range on that day. */
  side: "below" | "above" | "inside" | null;
  /** The first day of the stretch outside that lasts until `at`, without a gap. */
  since: string;
  years: number;
  rank: number;
  above: number;
}

export function usualStanding(rows: readonly UsualRangeDay[]): UsualStanding | null {
  let last = rows.length - 1;
  while (last >= 0 && rows[last]?.now === null) last--;
  const row = rows[last];
  if (!row || row.now === null) return null;
  const sideOf = (one: UsualRangeDay | undefined) => {
    if (!one || one.now === null || one.low === null || one.high === null) return null;
    return one.now < one.low ? "below" : one.now > one.high ? "above" : "inside";
  };
  const side = sideOf(row);
  let since = last;
  while ((side === "below" || side === "above") && sideOf(rows[since - 1]) === side) since--;
  return {
    at: row.day,
    side,
    since: (rows[since] as UsualRangeDay).day,
    years: row.years,
    rank: row.rank as number,
    above: row.above as number,
  };
}
