import {
  clampDate,
  compareDates,
  daysBetween,
  isPlainDate,
  type PlainDate,
  type PlainDateTime,
  parseTime,
} from "./date-utils.js";
import { epochOf, type TimeZoneId, timeZoneOffset, toInstant } from "./time-zone.js";
import type { Tone } from "./tone-styles.js";

/**
 * Where events stand in a calendar: side by side in a day, in lanes over a week. All of it is counted
 * in minutes and columns, so it draws nothing and measures nothing.
 */

/**
 * An event of a calendar. `start` and `end` have one of three forms, both the same:
 * - two days, "2026-12-24" and "2026-12-26": an all-day event. The last day belongs to it.
 * - two moments with their zone, "2026-12-24T14:00:00Z": they stand where the calendar's zone has them.
 * - two times without a zone, "2026-12-24T14:00": they stay at that time in every zone.
 */
export interface CalendarEvent<Data = unknown> {
  /** Its own in the calendar. Give each date of an event that repeats one: "yoga/2026-12-24". */
  id: string;
  title: string;
  start: string;
  /** The last day of an all-day event, or the moment at which one with a time is over. */
  end: string;
  /** The person, room or machine it is for. */
  resourceId?: string | undefined;
  /** The calendar it comes from, which gives it a colour. */
  calendarId?: string | undefined;
  /** Default: that of its calendar. */
  tone?: Tone | undefined;
  /** It can't be moved. Default `false`. */
  readOnly?: boolean | undefined;
  /** Whatever else you know about it. */
  data?: Data | undefined;
}

/** When an event is, as a calendar in one zone shows it. */
export interface EventSpan {
  /** It has days and no times. */
  allDay: boolean;
  /** All-day, or a day and longer: it stands above the hours, as a bar over its days. */
  long: boolean;
  startDate: PlainDate;
  /** The last day it is on. One that ends at midnight isn't on the day that begins then. */
  endDate: PlainDate;
  /** Minutes since midnight on `startDate`, by the clock on the wall. */
  startMinute: number;
  /** Minutes since midnight on `endDate`. 1440 is the midnight at its end. */
  endMinute: number;
  /** How long it really is, also when the clocks change under it. A day of an all-day event has 1440. */
  minutes: number;
}

export interface LayoutDayOptions {
  /** A shorter event is drawn this high, so that a finger finds it. Default 30. */
  minMinutes?: number | undefined;
}

/** An event in the column of a day. */
export interface DayEventBox<Event extends CalendarEvent = CalendarEvent> {
  event: Event;
  /** Minutes from midnight to its upper edge. */
  top: number;
  /** Its height in minutes, at least `minMinutes`. */
  height: number;
  /** The column its left edge is in, from 0. */
  column: number;
  /** How many columns share the width here. */
  columns: number;
  /** How many of them it takes. */
  span: number;
  /** It began on a day before. */
  startsBefore: boolean;
  /** It goes on after this day. */
  endsAfter: boolean;
}

export interface LayoutWeekOptions {
  /** Only events that are all-day, or a day and longer, as for the row above the hours. Default `false`. */
  longOnly?: boolean | undefined;
}

/** The piece of an event that is in a week. */
export interface WeekEventBar<Event extends CalendarEvent = CalendarEvent> {
  event: Event;
  /** The row it is in, from 0. */
  lane: number;
  /** The first day it takes, as a place in `days`. */
  column: number;
  /** How many days it takes. */
  span: number;
  /** It began before the first day here. */
  startsBefore: boolean;
  /** It goes on after the last day here. */
  endsAfter: boolean;
}

export interface WeekLayout<Event extends CalendarEvent = CalendarEvent> {
  /** The days it was made for. */
  days: readonly PlainDate[];
  /** The rows from top to bottom. In each, the bars from first to last. */
  lanes: WeekEventBar<Event>[][];
}

export interface FittedLanes<Event extends CalendarEvent = CalendarEvent> {
  /** The bars to draw. */
  lanes: WeekEventBar<Event>[][];
  /** For each day, the events there was no room for: "3 more" is the length of one. */
  hidden: Event[][];
}

const MINUTE = 60_000;
const DAY = 1440;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

/** What was said already: a calendar lays its events out in every render. */
const said = new Set<string>();

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  if (said.has(message)) return;
  said.add(message);
  console.warn(`Glowyx UI: ${message}`);
}

/** Clocks change on a quarter of an hour, so two moments in the same one share their offset. */
const QUARTER = 15 * MINUTE;
const offsets = new Map<TimeZoneId, Map<number, number>>();

/**
 * The zone's offset in milliseconds. Asking Intl takes longer than all the rest of a layout, and the
 * events of a week share their hours.
 */
function offsetAt(ms: number, zone: TimeZoneId): number {
  let known = offsets.get(zone);
  if (!known || known.size > 20_000) {
    known = new Map();
    offsets.set(zone, known);
  }
  const quarter = Math.floor(ms / QUARTER);
  let offset = known.get(quarter);
  if (offset === undefined) {
    offset = timeZoneOffset(ms, zone) * MINUTE;
    known.set(quarter, offset);
  }
  return offset;
}

/** The milliseconds of a time without a zone, as if it were in UTC, or `null` when it is none. */
function wallOf(text: string): number | null {
  const [day, time, rest] = text.split("T");
  if (rest !== undefined || !isPlainDate(day) || !parseTime(time)) return null;
  return Date.parse(`${text}Z`);
}

/** The real milliseconds between two times on the wall. */
function lengthOnWall(start: PlainDateTime, end: PlainDateTime, zone: TimeZoneId): number {
  const [from, to] = [Date.parse(`${start}Z`), Date.parse(`${end}Z`)];
  const day = DAY * MINUTE;
  // No zone is further from UTC than a day, so a change that matters is between these two.
  if (offsetAt(from - day, zone) === offsetAt(to + day, zone)) return to - from;
  return Date.parse(toInstant(end, zone)) - Date.parse(toInstant(start, zone));
}

const dayOf = (wall: number): PlainDate => new Date(wall).toISOString().slice(0, 10);
const minuteOf = (wall: number) =>
  Math.floor(wall / MINUTE) - Math.floor(wall / MINUTE / DAY) * DAY;

function endsEarly(event: CalendarEvent): void {
  warn(
    `the event ${JSON.stringify(event.id)} ends before it starts (${event.start}, ${event.end}). It is drawn at its start.`,
  );
}

function readSpan(event: CalendarEvent, zone: TimeZoneId): EventSpan {
  const { start, end } = event;
  if (isPlainDate(start) && isPlainDate(end)) {
    if (end < start) endsEarly(event);
    const endDate = clampDate(end, start);
    return {
      allDay: true,
      long: true,
      startDate: start,
      endDate,
      startMinute: 0,
      endMinute: DAY,
      minutes: (daysBetween(start, endDate) + 1) * DAY,
    };
  }

  let from = wallOf(start);
  let to = wallOf(end);
  let length: number;
  if (from !== null && to !== null) {
    length = to < from ? to - from : lengthOnWall(start, end, zone);
  } else if (from === null && to === null) {
    const [first, last] = [epochOf(start), epochOf(end)];
    length = last - first;
    from = first + offsetAt(first, zone);
    to = last + offsetAt(last, zone);
  } else {
    throw new RangeError(
      `${JSON.stringify(start)} and ${JSON.stringify(end)} don't have the same form: give two days, two moments with a zone or two times without one`,
    );
  }
  if (length < 0) endsEarly(event);
  // An hour that comes twice can end earlier on the wall than it began, and is no mistake.
  if (length < 0 || to < from) to = from;

  const startDate = dayOf(from);
  let endDate = dayOf(to);
  let endMinute = minuteOf(to);
  if (endMinute === 0 && endDate > startDate) {
    endDate = dayOf(to - MINUTE);
    endMinute = DAY;
  }
  return {
    allDay: false,
    long: to - from >= DAY * MINUTE,
    startDate,
    endDate,
    startMinute: minuteOf(from),
    endMinute,
    minutes: Math.max(0, length) / MINUTE,
  };
}

/** The last answer for each event: six weeks of a month ask about the same ones, in every render. */
const spans = new WeakMap<
  CalendarEvent,
  { start: string; end: string; zone: TimeZoneId; span: EventSpan }
>();

/**
 * When an event is, in days and minutes on the clocks of a zone. An event that ends before it starts
 * takes no time at its start. Throws a RangeError when its start or its end can't be read.
 */
export function eventSpan(event: CalendarEvent, timeZone: TimeZoneId): EventSpan {
  const { start, end } = event;
  const kept = spans.get(event);
  if (kept && kept.start === start && kept.end === end && kept.zone === timeZone) return kept.span;
  const span = readSpan(event, timeZone);
  spans.set(event, { start, end, zone: timeZone, span });
  return span;
}

interface Placed<Event> {
  event: Event;
  span: EventSpan;
}

/**
 * The events that are wanted, with their spans. One that can't be read is left out: it mustn't take the
 * page with it.
 */
function place<Event extends CalendarEvent>(
  events: readonly Event[],
  zone: TimeZoneId,
  isWanted: (span: EventSpan) => boolean,
): Placed<Event>[] {
  // An unknown zone is a mistake in the code, and not one of an event.
  offsetAt(0, zone);
  const placed: Placed<Event>[] = [];
  for (const event of events) {
    try {
      const span = eventSpan(event, zone);
      if (isWanted(span)) placed.push({ event, span });
    } catch (error) {
      warn(`the event ${JSON.stringify(event.id)} is left out: ${(error as Error).message}.`);
    }
  }
  return placed;
}

const byId = (a: Placed<CalendarEvent>, b: Placed<CalendarEvent>) =>
  a.event.id < b.event.id ? -1 : a.event.id > b.event.id ? 1 : 0;

/** By start, the longer one first, and by id at last, so that new data in another order changes nothing. */
const byStart = (a: Placed<CalendarEvent>, b: Placed<CalendarEvent>) =>
  compareDates(a.span.startDate, b.span.startDate) ||
  a.span.startMinute - b.span.startMinute ||
  b.span.minutes - a.span.minutes ||
  byId(a, b);

/** The order to read them in: what stands above the hours first. */
const toRead = (a: Placed<CalendarEvent>, b: Placed<CalendarEvent>) =>
  Number(b.span.long) - Number(a.span.long) || byStart(a, b);

const isOn = ({ startDate, endDate }: EventSpan, date: PlainDate) =>
  startDate <= date && date <= endDate;

/**
 * The events that are on a day, in the order to read them: all-day and long ones first, then by
 * start, a long one before a short one.
 */
export function eventsOnDay<Event extends CalendarEvent>(
  events: readonly Event[],
  date: PlainDate,
  timeZone: TimeZoneId,
): Event[] {
  return place(events, timeZone, (span) => isOn(span, date))
    .sort(toRead)
    .map(({ event }) => event);
}

/**
 * The boxes of a day's events among the hours, in the order to read them. Events that overlap share
 * the width, and only those: one busy hour doesn't make the rest of the day narrow. An event takes
 * the free columns beside it. All-day events and those of a day and longer aren't in it: they are bars
 * of layoutWeekEvents with `longOnly`.
 *
 * The box follows the clock on the wall. On the day the clocks go back, 01:30 to 02:30 is an hour high
 * though it may last two.
 */
export function layoutDayEvents<Event extends CalendarEvent>(
  events: readonly Event[],
  date: PlainDate,
  timeZone: TimeZoneId,
  options: LayoutDayOptions = {},
): DayEventBox<Event>[] {
  const least = Math.min(Math.max(options.minMinutes ?? 30, 1), DAY);
  const boxes = place(events, timeZone, (span) => !span.long && isOn(span, date))
    .sort(byStart)
    .map(({ event, span }): DayEventBox<Event> => {
      const startsBefore = span.startDate < date;
      const endsAfter = span.endDate > date;
      const start = startsBefore ? 0 : span.startMinute;
      const end = endsAfter ? DAY : span.endMinute;
      const height = Math.max(end - start, least);
      // A short one just before midnight moves up a little rather than out of the day.
      const top = Math.min(start, DAY - height);
      return { event, top, height, column: 0, columns: 1, span: 1, startsBefore, endsAfter };
    });

  // Those that touch one another, directly or through others, share one set of columns.
  let group: DayEventBox<Event>[][] = [];
  let groupEnd = 0;
  const close = () => {
    for (const [index, column] of group.entries()) {
      for (const box of column) {
        box.columns = group.length;
        const { top, height } = box;
        const isFree = (other: DayEventBox<Event>[]) =>
          other.every((one) => one.top >= top + height || one.top + one.height <= top);
        while (index + box.span < group.length && isFree(group[index + box.span] ?? [])) box.span++;
      }
    }
    group = [];
  };
  for (const box of boxes) {
    if (box.top >= groupEnd) close();
    // By the end of the last one in it: they come by start, so all before that are over as well.
    const free = group.findIndex((column) => {
      const last = column.at(-1);
      return !last || last.top + last.height <= box.top;
    });
    box.column = free < 0 ? group.length : free;
    if (free < 0) group.push([box]);
    else group[free]?.push(box);
    groupEnd = Math.max(groupEnd, box.top + box.height);
  }
  close();
  return boxes;
}

/**
 * The bars of a week's events, in lanes that stay the same from its first day to its last. `days` are
 * those that are shown, in order: a row of monthRows, five of them when the weekend is hidden, or any
 * other number. The bars that take the most days come first, then by start and by id.
 *
 * An event of less than a day has its bar on the day it starts, also when it goes on past midnight.
 */
export function layoutWeekEvents<Event extends CalendarEvent>(
  events: readonly Event[],
  days: readonly PlainDate[],
  timeZone: TimeZoneId,
  options: LayoutWeekOptions = {},
): WeekLayout<Event> {
  const [first = "", last = ""] = [days[0], days.at(-1)];
  const lastDay = ({ long, startDate, endDate }: EventSpan) => (long ? endDate : startDate);
  const isInWeek = (span: EventSpan) =>
    (span.long || !options.longOnly) && span.startDate <= last && lastDay(span) >= first;
  const bars = place(events, timeZone, isInWeek)
    .flatMap(({ event, span }) => {
      const endDate = lastDay(span);
      const column = days.findIndex((day) => day >= span.startDate);
      const until = days.filter((day) => day <= endDate).length - 1;
      // Only on days that aren't shown, as on a hidden weekend.
      if (until < column) return [];
      return [{ event, span, column, until, endDate }];
    })
    .sort(
      (a, b) =>
        b.until - b.column - (a.until - a.column) ||
        a.column - b.column ||
        Number(b.span.long) - Number(a.span.long) ||
        byStart(a, b),
    );

  const lanes: WeekEventBar<Event>[][] = [];
  for (const { event, span, column, until, endDate } of bars) {
    const isFree = (lane: WeekEventBar<Event>[]) =>
      lane.every((bar) => bar.column > until || bar.column + bar.span <= column);
    const found = lanes.findIndex(isFree);
    const lane = found < 0 ? lanes.length : found;
    const bar = {
      event,
      lane,
      column,
      span: until - column + 1,
      startsBefore: span.startDate < first,
      endsAfter: endDate > last,
    };
    if (found < 0) lanes.push([bar]);
    else lanes[found]?.push(bar);
  }
  for (const lane of lanes) lane.sort((a, b) => a.column - b.column);
  return { days, lanes };
}

/**
 * What to draw when there is room for `max` rows. On a day with more, the last row is for the words
 * "3 more", so all that would stand there or below is hidden: "2 more", and never one event with one
 * behind it. A bar over several days is hidden on all of them, as half a bar would say a wrong date.
 */
export function fitEventLanes<Event extends CalendarEvent>(
  layout: WeekLayout<Event>,
  max: number,
): FittedLanes<Event> {
  const { days, lanes } = layout;
  const rows = Math.max(0, Math.floor(max) || 0);
  const hidden = days.map((): Event[] => []);
  const daysOf = ({ column, span }: WeekEventBar<Event>) =>
    Array.from({ length: span }, (_, i) => column + i);

  for (const bar of lanes.slice(rows).flat()) {
    for (const day of daysOf(bar)) hidden[day]?.push(bar.event);
  }
  // The bars of the last row make way where something is hidden. Decided for all of them at once: one
  // that goes leaves its place to the words on its own days only.
  const last = lanes[rows - 1] ?? [];
  const goes = last.filter((bar) => daysOf(bar).some((day) => (hidden[day]?.length ?? 0) > 0));
  for (const bar of goes) {
    // It stood above the others.
    for (const day of daysOf(bar)) hidden[day]?.unshift(bar.event);
  }
  const shown = lanes.slice(0, rows).map((lane) => lane.filter((bar) => !goes.includes(bar)));
  return { lanes: shown, hidden };
}
