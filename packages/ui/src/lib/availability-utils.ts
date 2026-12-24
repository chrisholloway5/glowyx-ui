import {
  addDays,
  daysBetween,
  isPlainDate,
  minutesToTime,
  type PlainDate,
  type PlainDateTime,
  type PlainTime,
  timeToMinutes,
  type Weekday,
} from "./date-utils.js";
import {
  dayBounds,
  epochOf,
  type InstantLike,
  nextClockChange,
  type TimeZoneId,
  toInstant,
  toWallTime,
} from "./time-zone.js";

/**
 * Weekly hours as data, and what follows from them. Nothing here reads the clock, so a server can
 * check a booking with the same functions that offered it.
 */

/**
 * From one time on the wall to another: "09:00" to "17:00". An end that is earlier than the start is
 * on the next day, and "00:00" is the end of the day: "00:00" to "00:00" is all day long.
 */
export interface HoursSpan {
  start: PlainTime;
  end: PlainTime;
}

/** Other hours for one date. They take the place of the weekday's. */
export interface HoursOverride {
  date: PlainDate;
  /** Empty when it is closed. */
  spans: readonly HoursSpan[];
  /** Why: "Holiday hours". */
  label?: string | undefined;
}

/** The hours of a place or a person, on the clocks of its zone. */
export interface WeeklyHours {
  timeZone: TimeZoneId;
  /** By weekday, from 0 (Sunday) to 6. A day without spans is closed. */
  week: { readonly [Day in Weekday]?: readonly HoursSpan[] | undefined };
  /** When two have the same date, the last one counts. */
  overrides?: readonly HoursOverride[] | undefined;
}

export interface OpeningStateOptions {
  /** How many minutes before the end it closes soon. Default 30. */
  soon?: number | undefined;
}

export interface OpeningState {
  open: boolean;
  /** Open, but not for long. */
  closesSoon: boolean;
  /** When it closes, or opens next, as an ISO text. `null` when it doesn't within 14 days. */
  changesAt: string | null;
  /** The other hours of today, where the place is. */
  override?: HoursOverride | undefined;
}

/** From a moment to another, or from a day to another that belongs to it as well. */
export interface AvailabilityRange {
  start: InstantLike | PlainDate;
  end: InstantLike | PlainDate;
}

export interface AvailableSpansOptions {
  /** What is taken. Days are whole days in the zone of the hours. */
  busy?: readonly AvailabilityRange[] | undefined;
  /** Cuts the free time into pieces of so many minutes. Default: each free span as a whole. */
  duration?: number | undefined;
  /** How many minutes after one another the pieces start, counted from the opening. Default: `duration`. */
  step?: number | undefined;
  /** The time it is: what has begun by then isn't free any more. */
  now?: InstantLike | undefined;
  /** How many minutes ahead somebody has to book. It needs `now`. Default 0. */
  notice?: number | undefined;
}

/** Free time, as ISO texts. */
export interface AvailableSpan {
  start: string;
  end: string;
}

/** Days in a row with the same hours. */
export interface EqualDays {
  days: Weekday[];
  /** Empty when they are closed. */
  spans: readonly HoursSpan[];
}

/** What one person answered. */
export interface AvailabilityResponse {
  id: string;
  /**
   * The starts of the slots that suit: moments with their zone, or "1T09:00" for a Monday of any week.
   * Empty when none does, and `null` when there is no answer yet.
   */
  slots: readonly string[] | null | undefined;
}

export interface CommonTime {
  /** In the form of the slots. */
  start: string;
  end: string;
  /** Who can come for all of it, in the order of the answers. */
  ids: string[];
  /** How many people answered at all. */
  answered: number;
}

const MINUTE = 60_000;
const DAY = 1440;
/** How many days ahead a change is looked for. */
const AHEAD = 14;

type Interval = readonly [start: number, end: number];

const iso = (ms: number) => new Date(ms).toISOString();

/** The moment of a time on the wall. One that the clocks leave out is when they jump. */
function momentOf(wall: PlainDateTime, zone: TimeZoneId): number {
  const moment = toInstant(wall, zone);
  if (toWallTime(moment, zone) === wall) return Date.parse(moment);
  const change = nextClockChange(toInstant(wall, zone, { pick: "earlier" }), zone);
  return Date.parse(change?.at ?? moment);
}

const overrideOf = ({ overrides = [] }: WeeklyHours, date: PlainDate) =>
  overrides.filter((override) => override.date === date).at(-1);

/** 4 January 1970 was a Sunday. */
const weekdayOf = (date: PlainDate) => (((daysBetween("1970-01-04", date) % 7) + 7) % 7) as Weekday;

/** When it is open from the spans of one date, also those that run into the next. */
function openOn(hours: WeeklyHours, date: PlainDate): Interval[] {
  const { timeZone, week } = hours;
  const spans = overrideOf(hours, date)?.spans ?? week[weekdayOf(date)] ?? [];
  return spans.flatMap(({ start, end }): Interval[] => {
    const [from, to] = [timeToMinutes(start), timeToMinutes(end)];
    // Nobody who writes 09:00 to 09:00 means a day and a night.
    if (from === to && to > 0) return [];
    const last = to > from ? date : addDays(date, 1);
    const open = momentOf(`${date}T${start}`, timeZone);
    const close = momentOf(`${last}T${end}`, timeZone);
    // Nothing is left of a span inside the hour that the clocks leave out.
    return close > open ? [[open, close]] : [];
  });
}

/** In order, with those that touch or overlap made one. */
function joined(intervals: readonly Interval[]): Interval[] {
  const all: [number, number][] = [];
  for (const [start, end] of [...intervals].sort((a, b) => a[0] - b[0])) {
    const last = all.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else all.push([start, end]);
  }
  return all;
}

const openBetween = (hours: WeeklyHours, first: PlainDate, last: PlainDate) =>
  Array.from({ length: Math.max(0, daysBetween(first, last) + 1) }, (_, i) =>
    openOn(hours, addDays(first, i)),
  ).flat();

/**
 * Whether it is open at a moment, and when that changes. A night that began the day before runs to
 * its end, whatever the hours of the new day are.
 */
export function openingState(
  hours: WeeklyHours,
  now: InstantLike,
  options: OpeningStateOptions = {},
): OpeningState {
  const { soon = 30 } = options;
  const time = epochOf(now);
  const today = toWallTime(time, hours.timeZone).slice(0, 10);
  // From yesterday, for a night. One day more than is looked at, for a span that goes on in it.
  const times = joined(openBetween(hours, addDays(today, -1), addDays(today, AHEAD + 1)));
  const next = times.find(([, end]) => end > time);
  const open = next !== undefined && next[0] <= time;
  const change = next?.[open ? 1 : 0] ?? Number.POSITIVE_INFINITY;
  const isNear = change - time <= AHEAD * DAY * MINUTE;
  const override = overrideOf(hours, today);
  return {
    open,
    closesSoon: open && change - time <= soon * MINUTE,
    changesAt: isNear ? iso(change) : null,
    ...(override && { override }),
  };
}

/** A range as moments. Of days, the last one belongs to it whole. */
function intervalOf({ start, end }: AvailabilityRange, zone: TimeZoneId): Interval {
  return [
    isPlainDate(start) ? Date.parse(dayBounds(start, zone).start) : epochOf(start),
    isPlainDate(end) ? Date.parse(dayBounds(end, zone).end) : epochOf(end),
  ];
}

/** What is left of the intervals without the taken ones, which are in order and don't touch. */
function without(intervals: readonly Interval[], taken: readonly Interval[]): Interval[] {
  return intervals.flatMap(([start, end]) => {
    const free: Interval[] = [];
    let from = start;
    for (const [busyFrom, busyTo] of taken) {
      if (busyTo <= from || busyFrom >= end) continue;
      if (busyFrom > from) free.push([from, busyFrom]);
      from = busyTo;
    }
    if (from < end) free.push([from, end]);
    return free;
  });
}

/**
 * The free time in a range: when it is open, without what is taken. With a `duration` these are the
 * starts one can book, each with its end; a piece belongs to the range it starts in. `range` holds
 * days where the place is, or moments, as for a day of the reader's own (see dayBounds).
 *
 * It knows only what it is given. Somebody may have booked since, so when a booking comes in, let the
 * server call this again with what is taken by then, and look for the start in the answer.
 */
export function availableSpans(
  hours: WeeklyHours,
  range: AvailabilityRange,
  options: AvailableSpansOptions = {},
): AvailableSpan[] {
  const { busy = [], duration, step = duration, now, notice = 0 } = options;
  const { timeZone } = hours;
  if (notice > 0 && now === undefined) {
    throw new RangeError("availableSpans needs `now` to know what `notice` leaves out");
  }
  const [from, to] = intervalOf(range, timeZone);
  if (!(from < to)) return [];
  const earliest = now === undefined ? Number.NEGATIVE_INFINITY : epochOf(now) + notice * MINUTE;

  // A piece may run on after the range, and a night begins before it.
  const length = duration && duration > 0 ? duration * MINUTE : 0;
  const dayAt = (ms: number) => toWallTime(ms, timeZone).slice(0, 10);
  const opened = openBetween(hours, addDays(dayAt(from), -1), addDays(dayAt(to + length), 1));
  const taken = joined(busy.map((one) => intervalOf(one, timeZone)).filter(([a, b]) => a < b));
  const free = without(joined(opened), taken);

  if (length === 0) {
    return free
      .map(([start, end]): Interval => [Math.max(start, from, earliest), Math.min(end, to)])
      .filter(([start, end]) => start < end)
      .map(([start, end]) => ({ start: iso(start), end: iso(end) }));
  }

  const every = Math.max(1, step || 1) * MINUTE;
  // Counted from each opening and not from the end of what is taken: 9:00, 9:30, 10:00, whatever
  // somebody else has booked.
  const starts = new Set<number>();
  for (const [open, close] of opened) {
    const skipped = Math.max(0, Math.ceil((Math.max(from, earliest) - open) / every));
    for (let start = open + skipped * every; start < close && start < to; start += every) {
      starts.add(start);
    }
  }
  return [...starts]
    .sort((a, b) => a - b)
    .filter((start) => free.some(([a, b]) => a <= start && start + length <= b))
    .map((start) => ({ start: iso(start), end: iso(start + length) }));
}

/**
 * The days of a week, with those in a row that have the same hours as one: Monday to Friday, then
 * Saturday, then Sunday. `weekStartsOn` is 0 (Sunday) to 6; weekStartOf gives a language's own.
 */
export function groupEqualDays(week: WeeklyHours["week"], weekStartsOn = 1): EqualDays[] {
  const groups: EqualDays[] = [];
  const written = (spans: readonly HoursSpan[]) =>
    spans.map(({ start, end }) => `${start} ${end}`).join();
  for (let i = 0; i < 7; i++) {
    const day = ((weekStartsOn + i) % 7) as Weekday;
    // In the order of the day, as an editor may keep them in the order they were typed.
    const spans = [...(week[day] ?? [])].sort((a, b) => (a.start < b.start ? -1 : 1));
    const last = groups.at(-1);
    if (last && written(last.spans) === written(spans)) last.days.push(day);
    else groups.push({ days: [day], spans });
  }
  return groups;
}

const weekSlot = /^([0-6])T(\d\d:\d\d)$/;

/** Minutes since Sunday, or a moment's since 1970. */
function minuteOf(slot: string): number {
  const [, day, time] = weekSlot.exec(slot) ?? [];
  return day && time ? Number(day) * DAY + timeToMinutes(time) : epochOf(slot) / MINUTE;
}

/**
 * The times that suit the most people: the fullest first, then the longest, then the earliest. Each is
 * as long as the same people can stay. `minutes` is the length of a slot. People who haven't answered
 * don't count.
 */
export function commonTimes(
  responses: readonly AvailabilityResponse[],
  minutes: number,
): CommonTime[] {
  if (!(minutes > 0)) throw new RangeError(`A slot can't be ${minutes} minutes long`);
  const answers = responses.filter(({ slots }) => slots != null);
  const people = new Map<number, Set<string>>();
  let isWeek = false;
  for (const { id, slots } of answers) {
    for (const slot of slots ?? []) {
      isWeek ||= weekSlot.test(slot);
      const at = minuteOf(slot);
      const those = people.get(at);
      if (those) those.add(id);
      else people.set(at, new Set([id]));
    }
  }

  const found: { from: number; to: number; ids: string[] }[] = [];
  for (const [from, first] of people) {
    const before = people.get(from - minutes);
    let ids = [...first];
    for (let to = from + minutes; ids.length > 0; to += minutes) {
      const next = people.get(to);
      const staying = ids.filter((id) => next?.has(id));
      // Only when somebody leaves, and only if they couldn't all have come earlier.
      if (staying.length < ids.length && !ids.every((id) => before?.has(id))) {
        found.push({ from, to, ids });
      }
      ids = staying;
    }
  }
  const write = (minute: number) =>
    isWeek
      ? `${Math.floor(minute / DAY) % 7}T${minutesToTime(minute)}`
      : iso(Math.round(minute * MINUTE));
  const order = new Map(answers.map(({ id }, i) => [id, i]));
  return found
    .sort(
      (a, b) => b.ids.length - a.ids.length || b.to - b.from - (a.to - a.from) || a.from - b.from,
    )
    .map(({ from, to, ids }) => ({
      start: write(from),
      end: write(to),
      ids: ids.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0)),
      answered: answers.length,
    }));
}
