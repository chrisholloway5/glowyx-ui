import type { HoursSpan, WeeklyHours } from "./availability-utils.js";
import { addDays, type PlainDate, parseTime, type Weekday } from "./date-utils.js";
import { dayBounds, nextClockChange, type TimeZoneId } from "./time-zone.js";

/**
 * The sums of Time Grid: which rows it has, and what is special about the hours of a day. All times
 * are minutes since midnight on the wall clock.
 */

/** From one minute to another, which doesn't belong to it. */
export interface MinuteSpan {
  start: number;
  end: number;
}

/** What the clocks do on a day on which they change. */
export interface DayClockChange extends MinuteSpan {
  /** The span doesn't exist, or it comes twice. */
  kind: "missing" | "repeated";
  /** The first moment with the new time, as an ISO text. */
  at: string;
}

const HOUR = 60;
const DAY = 1440;
const MINUTE = 60_000;

/** The least height of a slot in px, so that a finger finds it (WCAG 2.5.8). */
const LEAST = 24;

/** The hours of a grid in minutes, at least one of them and inside one day. */
export function gridSpan(startHour: number, endHour: number): MinuteSpan {
  const start = Math.min(Math.max(0, Math.round(startHour * HOUR) || 0), DAY - HOUR);
  const end = Math.min(Math.round(endHour * HOUR) || DAY, DAY);
  return { start, end: Math.max(end, start + HOUR) };
}

/**
 * How many minutes a slot has: as many as asked, or so many of them joined that it is 24 px high.
 * Joined ones begin at full hours, or divide one.
 */
export function slotLength(slotMinutes: number, hourHeight: number): number {
  const asked = Math.min(DAY, Math.max(1, Math.round(slotMinutes) || 30));
  const height = Math.max(1, hourHeight || 0);
  const isHigh = (minutes: number) => (minutes * height) / HOUR >= LEAST;
  for (let minutes = asked; minutes < DAY; minutes += asked) {
    const isEven = minutes === asked || HOUR % minutes === 0 || minutes % HOUR === 0;
    if (isEven && isHigh(minutes)) return minutes;
  }
  return DAY;
}

/** Where the slots begin. The last one is shorter when they don't come out even. */
export function slotStarts({ start, end }: MinuteSpan, length: number): number[] {
  return Array.from({ length: Math.ceil((end - start) / length) }, (_, i) => start + i * length);
}

const minutesOf = (time: string) => {
  const parts = parseTime(time);
  // Midnight at the end of a day has no text of its own in a PlainTime.
  if (!parts && time !== "24:00") {
    throw new RangeError(`${JSON.stringify(time)} is not a time such as "09:00"`);
  }
  return parts ? parts.hours * HOUR + parts.minutes : DAY;
};

const isList = (hours: readonly HoursSpan[] | WeeklyHours["week"]): hours is readonly HoursSpan[] =>
  Array.isArray(hours);

/** The parts of a grid's day that lie outside the hours somebody is there. `hours` has the same spans for each day, or its own by weekday. */
export function closedSpans(
  date: PlainDate | undefined,
  hours: readonly HoursSpan[] | WeeklyHours["week"],
  grid: MinuteSpan,
): MinuteSpan[] {
  const spansOn = (day: PlainDate | undefined) => {
    if (isList(hours)) return hours;
    if (!day) return [];
    return hours[new Date(`${day}T00:00Z`).getUTCDay() as Weekday] ?? [];
  };
  const open: MinuteSpan[] = [];
  for (const span of spansOn(date)) {
    const [start, end] = [minutesOf(span.start), minutesOf(span.end)];
    open.push({ start, end: end > start ? end : DAY });
  }
  // The end of a night that began the day before.
  for (const span of spansOn(date && addDays(date, -1))) {
    const [start, end] = [minutesOf(span.start), minutesOf(span.end)];
    if (end <= start) open.push({ start: 0, end });
  }
  open.sort((a, b) => a.start - b.start);
  const closed: MinuteSpan[] = [];
  let at = grid.start;
  for (const { start, end } of [...open, { start: grid.end, end: grid.end }]) {
    const until = Math.min(start, grid.end);
    if (until > at) closed.push({ start: at, end: until });
    at = Math.max(at, end);
  }
  return closed;
}

/** What the clocks do on a day: which part is missing or comes twice, or `null` on nearly all days. */
export function clockChangeOn(date: PlainDate, timeZone: TimeZoneId): DayClockChange | null {
  const { start, end } = dayBounds(date, timeZone);
  const [first, last] = [Date.parse(start), Date.parse(end)];
  if (last - first === DAY * MINUTE || last <= first) return null;
  // From a moment before, as the clocks may change at midnight itself.
  const change = nextClockChange(first - 1, timeZone);
  if (!change || Date.parse(change.at) >= last) return null;
  const { at, from, to } = change;
  const wall = Date.parse(at) + from * MINUTE - Date.parse(`${date}T00:00Z`);
  const minute = Math.round(wall / MINUTE);
  return to > from
    ? { kind: "missing", start: minute, end: minute + to - from, at }
    : { kind: "repeated", start: minute - (from - to), end: minute, at };
}
