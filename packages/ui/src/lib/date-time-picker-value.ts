import {
  type DateMatcher,
  isPlainDate,
  matchesDate,
  minutesToTime,
  type PlainDate,
  type PlainDateTime,
  type PlainTime,
  parseTime,
  roundTime,
} from "./date-utils.js";
import { dayBounds, epochOf, type TimeZoneId, toInstant, toWallTime } from "./time-zone.js";

/**
 * The sums of Date Time Picker: a value is what a clock shows ("2026-12-24T14:30"), or with a zone a
 * moment ("2026-12-24T14:30:00Z"). A "wall" is always the first of the two.
 * Kept free of "use client" so any module can import it.
 */
export interface DateTimeRules {
  zone: TimeZoneId | undefined;
  /** Whether a time has seconds. */
  seconds: boolean;
  min: string | null | undefined;
  max: string | null | undefined;
  isDateDisabled: DateMatcher | undefined;
  isTimeDisabled: ((time: PlainTime, date: PlainDate) => boolean) | undefined;
}

export type DateTimeProblem = "too-early" | "too-late" | "unavailable";

const DAY = 86_400_000;
const MINUTE = 60_000;

const isWall = (text: string) => {
  const [day, time, rest] = text.split("T");
  return isPlainDate(day) && parseTime(time) !== null && rest === undefined;
};

/** Whether it says all that a value has to say here. Without its zone a moment could be any of 24. */
export function isDateTime(value: string, zone: TimeZoneId | undefined): boolean {
  if (!zone) return isWall(value);
  try {
    epochOf(value);
    return true;
  } catch {
    return false;
  }
}

/** A number to compare by. */
const orderOf = (value: string, zone: TimeZoneId | undefined) =>
  zone ? epochOf(value) : Date.parse(`${value}Z`);

export const isSameDateTime = (a: string | null, b: string | null, zone: TimeZoneId | undefined) =>
  a === b || (a !== null && b !== null && orderOf(a, zone) === orderOf(b, zone));

/** What the clocks show at a value. */
export function wallOf(value: string, { zone, seconds }: Pick<DateTimeRules, "zone" | "seconds">) {
  const wall = zone ? toWallTime(value, zone, { seconds: true }) : value;
  return seconds && wall.length === 16 ? `${wall}:00` : wall.slice(0, seconds ? 19 : 16);
}

/** "2026-12-24T14:30:00.000Z" without its thousandths, which nobody chose. */
const plain = (instant: string) => instant.replace(/\.000Z$/, "Z");

/** The values at which the clocks show it: one, two in the hour that comes twice, none in the one left out. */
export function valuesAt(wall: PlainDateTime, zone: TimeZoneId | undefined): string[] {
  if (!zone) return [wall];
  const both = (["earlier", "later"] as const).map((pick) => toInstant(wall, zone, { pick }));
  const shown = wall.length === 16 ? `${wall}:00` : wall;
  return [...new Set(both)]
    .filter((instant) => toWallTime(instant, zone, { seconds: true }) === shown)
    .map(plain);
}

/** A limit as a number. A day alone counts with all its hours. */
function limitOf(rules: DateTimeRules, end: "min" | "max"): number | null {
  const { [end]: limit, zone } = rules;
  if (!limit) return null;
  if (isPlainDate(limit)) {
    if (!zone) return Date.parse(`${limit}T${end === "min" ? "00:00:00" : "23:59:59"}Z`);
    const { start, end: next } = dayBounds(limit, zone);
    return end === "min" ? Date.parse(start) : Date.parse(next) - 1;
  }
  return isDateTime(limit, zone) ? orderOf(limit, zone) : null;
}

/**
 * A limit as the clocks show it, for the parts that know of no zones. In the hour that comes twice it
 * is only the day: 02:10 may be after 02:50 there, and `problemOf` knows.
 */
export function wallLimit(rules: DateTimeRules, end: "min" | "max"): string | undefined {
  const { zone, seconds } = rules;
  let at = limitOf(rules, end);
  if (at === null) return undefined;
  // The first whole minute that isn't before it.
  if (end === "min" && !seconds) at = Math.ceil(at / MINUTE) * MINUTE;
  const instant = new Date(at).toISOString();
  const wall = zone ? wallOf(instant, rules) : instant.slice(0, seconds ? 19 : 16);
  return valuesAt(wall, zone).length > 1 ? wall.slice(0, 10) : wall;
}

export function problemOf(value: string, rules: DateTimeRules): DateTimeProblem | null {
  const at = orderOf(value, rules.zone);
  const [min, max] = [limitOf(rules, "min"), limitOf(rules, "max")];
  if (min !== null && at < min) return "too-early";
  if (max !== null && at > max) return "too-late";
  const [day = "", time = ""] = wallOf(value, rules).split("T");
  const isOut =
    matchesDate(day, rules.isDateDisabled) || rules.isTimeDisabled?.(time.slice(0, 5), day);
  return isOut ? "unavailable" : null;
}

/**
 * The value for what the clocks show. A time they leave out is moved on by as much as they are. Of a
 * time that comes twice it is the first, or the second where the last value was a second one too, so
 * that a change of the minutes doesn't go back by an hour.
 */
export function valueAt(
  wall: PlainDateTime,
  rules: DateTimeRules,
  last?: string | null,
): { value: string; isMoved: boolean } {
  const { zone } = rules;
  const values = valuesAt(wall, zone);
  if (zone && values.length === 0) return { value: plain(toInstant(wall, zone)), isMoved: true };
  const free = values.filter((value) => !problemOf(value, rules));
  const among = free.length > 0 ? free : values;
  const wasSecond =
    last != null &&
    values.length > 1 &&
    isSameDateTime(valuesAt(wallOf(last, rules), zone)[1] ?? null, last, zone);
  return { value: among.at(wasSecond ? -1 : 0) ?? wall, isMoved: false };
}

/**
 * Tells of each time whether it can be chosen on that day. One answer for all of a day's times: the
 * zone is asked once, and for each time only on the two days a year on which the clocks change.
 */
export function freeTimesOn(day: PlainDate, rules: DateTimeRules): (time: PlainTime) => boolean {
  const { zone, seconds, isTimeDisabled } = rules;
  const [min, max] = [limitOf(rules, "min"), limitOf(rules, "max")];
  const bounds = zone && dayBounds(day, zone);
  const start = bounds ? Date.parse(bounds.start) : Date.parse(`${day}T00:00Z`);
  const isEven = !bounds || Date.parse(bounds.end) - start === DAY;
  const momentsOf = (time: PlainTime) =>
    isEven
      ? [start + Date.parse(`1970-01-01T${time}Z`)]
      : valuesAt(`${day}T${time}`, zone).map(Date.parse);
  return (time) => {
    if (isTimeDisabled?.(time.slice(0, 5), day)) return false;
    // A minute is open while one of its seconds is.
    const rest = seconds && time.length === 5 ? 59_000 : 0;
    return momentsOf(time).some(
      (at) => (min === null || at + rest >= min) && (max === null || at <= max),
    );
  };
}

const withSeconds = (time: PlainTime, { seconds }: DateTimeRules) =>
  seconds && time.length === 5 ? `${time}:00` : time;

/** The time a day gets when it is pressed: the wanted one or the nearest that is free, `null` for none. */
export function timeFor(
  day: PlainDate,
  rules: DateTimeRules,
  wish: {
    /** The time that is there already. */
    time: PlainTime | null;
    defaultTime: PlainTime | undefined;
    /** What the clocks show now. */
    now: PlainDateTime | null;
    step: number;
  },
): PlainTime | null {
  const { time, defaultTime, now, step } = wish;
  const next = now?.slice(0, 10) === day ? roundTime(now.slice(11, 16), step, "up") : "09:00";
  const wanted = withSeconds(time ?? defaultTime ?? next, rules);
  const isFree = freeTimesOn(day, rules);
  // One the clocks leave out is moved on, and that has to be free.
  const real = wallOf(valueAt(`${day}T${wanted}`, rules).value, rules);
  if (real.slice(0, 10) === day && isFree(real.slice(11))) return wanted;
  let before: PlainTime | null = null;
  for (let at = 0; at < 1440; at += step) {
    const one = withSeconds(minutesToTime(at), rules);
    if (!isFree(one)) continue;
    if (one >= wanted) return one;
    before = one;
  }
  return before;
}

/** The step that has begun, or the next where that one is over already by the limits. */
export function valueNow(
  now: number,
  readersZone: TimeZoneId,
  step: number,
  rules: DateTimeRules,
): string | null {
  const wall = toWallTime(now, rules.zone ?? readersZone);
  for (const direction of ["down", "up"] as const) {
    const cut = roundTime(wall, step, direction);
    const values = valuesAt(rules.seconds ? `${cut}:00` : cut, rules.zone);
    // In the hour that comes twice, the one that it is.
    const value = (rules.zone && values.filter((one) => epochOf(one) <= now).at(-1)) || values[0];
    if (value && !problemOf(value, rules)) return value;
  }
  return null;
}
