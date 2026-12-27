import {
  addDays,
  daysBetween,
  isPlainDate,
  minutesToTime,
  type PlainDate,
  type PlainDateTime,
  startOfWeek,
  timeToMinutes,
} from "./date-utils.js";
import { type CalendarEvent, type EventSpan, eventSpan } from "./event-layout.js";
import {
  dayBounds,
  epochOf,
  localTimeZone,
  nextClockChange,
  type TimeZoneId,
  timeZoneOffset,
  toInstant,
  toWallTime,
} from "./time-zone.js";

/**
 * Time as a line, with the bookings of a person, a room or a car along it. Free of React and of the
 * page. A place on the line is a number: days from its start, or real minutes on the scale of hours.
 */

export type ResourceScale = "hour" | "day" | "week";

/** Where something can be put down: a day, or its hours up to the next change of the clocks. */
export interface ScheduleSlot {
  date: PlainDate;
  from: number;
  to: number;
  /** By the clock on the wall. Only on the scale of hours. */
  startMinute?: number | undefined;
  endMinute?: number | undefined;
  /** How many minutes that clock is ahead of UTC, which tells two equal hours apart. */
  offset?: number | undefined;
}

/** What is one cell in each row: a day, or a week on the scale of weeks. */
export interface ScheduleUnit {
  start: PlainDate;
  /** The last day of it. */
  end: PlainDate;
  from: number;
  to: number;
  slots: readonly ScheduleSlot[];
}

export interface ScheduleHour {
  wall: PlainDateTime;
  from: number;
}

export interface ScheduleAxis {
  scale: ResourceScale;
  zone: TimeZoneId;
  start: PlainDate;
  end: PlainDate;
  /** Where it ends. */
  size: number;
  units: readonly ScheduleUnit[];
  /** The full hours, none on the other scales. A day has 23 or 25 when the clocks change. */
  hours: readonly ScheduleHour[];
  /** The moments between which each day is shown, only on the scale of hours. */
  bounds: readonly { open: number; close: number; from: number }[];
}

export interface ScheduleAxisOptions {
  scale: ResourceScale;
  start: PlainDate;
  end: PlainDate;
  zone: TimeZoneId;
  weekStartsOn: number;
  /** The hours that are shown of each day. */
  startHour: number;
  endHour: number;
}

const DAY = 1440;
const MINUTE = 60_000;

const minuteAt = (ms: number, zone: TimeZoneId) => timeToMinutes(toWallTime(ms, zone).slice(11));

/** The moment a day has reached an hour. 24 is the midnight at its end. */
const momentAt = (date: PlainDate, hour: number, zone: TimeZoneId) =>
  hour === 24
    ? epochOf(dayBounds(date, zone).end)
    : hour === 0
      ? epochOf(dayBounds(date, zone).start)
      : epochOf(toInstant(`${date}T${minutesToTime(hour * 60)}`, zone));

function hoursAxis({ start, end, zone, startHour, endHour }: ScheduleAxisOptions) {
  const units: ScheduleUnit[] = [];
  const hours: ScheduleHour[] = [];
  const bounds: { open: number; close: number; from: number }[] = [];
  let from = 0;
  let change: number | null | undefined;
  for (let date = start; date <= end; date = addDays(date, 1)) {
    const open = momentAt(date, startHour, zone);
    const close = Math.max(open, momentAt(date, endHour, zone));
    const at = (ms: number) => from + (ms - open) / MINUTE;
    bounds.push({ open, close, from });
    for (let ms = open; ms < close; ms += 60 * MINUTE) {
      hours.push({ wall: toWallTime(ms, zone), from: at(ms) });
    }

    const slots: ScheduleSlot[] = [];
    let since = open;
    while (since < close) {
      if (change === undefined || (change !== null && change <= since)) {
        const next = nextClockChange(since, zone);
        change = next && epochOf(next.at);
      }
      const until = change !== null && change < close ? change : close;
      const startMinute = minuteAt(since, zone);
      slots.push({
        ...{ date, from: at(since), to: at(until), startMinute },
        endMinute: startMinute + (until - since) / MINUTE,
        offset: timeZoneOffset(since, zone),
      });
      since = until;
    }
    const to = at(close);
    units.push({ start: date, end: date, from, to, slots });
    from = to;
  }
  return { units, hours, bounds, size: from };
}

function daysAxis({ scale, start, end, weekStartsOn }: ScheduleAxisOptions) {
  const units: ScheduleUnit[] = [];
  for (let first = start; first <= end; ) {
    const last = scale === "week" ? addDays(startOfWeek(first, weekStartsOn), 6) : first;
    const until = last > end ? end : last;
    const from = daysBetween(start, first);
    const slots = Array.from({ length: daysBetween(first, until) + 1 }, (_, i) => ({
      ...{ date: addDays(first, i), from: from + i, to: from + i + 1 },
    }));
    units.push({ start: first, end: until, from, to: from + slots.length, slots });
    first = addDays(until, 1);
  }
  return { units, hours: [], bounds: [], size: daysBetween(start, end) + 1 };
}

/** The line from one day to another, cut into its cells. */
export function scheduleAxis(options: ScheduleAxisOptions): ScheduleAxis {
  const { scale, zone, start, end } = options;
  const parts = scale === "hour" ? hoursAxis(options) : daysAxis(options);
  return { scale, zone, start, end, ...parts };
}

const isFloating = (text: string) => !/(?:Z|[+-]\d\d:\d\d)$/i.test(text);

/** When an event with times begins and is over, in ms. */
function momentsOf({ start }: Pick<CalendarEvent, "start">, span: EventSpan, zone: TimeZoneId) {
  const from = epochOf(isFloating(start) ? toInstant(start, zone) : start);
  return { from, to: from + span.minutes * MINUTE };
}

/** The last day that begins at a value or before it, or the first. */
function dayAt(bounds: ScheduleAxis["bounds"], by: "open" | "from", value: number): number {
  let low = 0;
  let high = bounds.length - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if ((bounds[middle]?.[by] ?? 0) <= value) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** Where a moment is on a line of hours, or the nearest place that is shown. */
export function placeOfMoment({ bounds }: ScheduleAxis, ms: number): number {
  const day = bounds[dayAt(bounds, "open", ms)];
  if (!day) return 0;
  return day.from + (Math.min(Math.max(ms, day.open), day.close) - day.open) / MINUTE;
}

export interface SchedulePlace {
  from: number;
  to: number;
  /** It began before what is shown. */
  startsBefore: boolean;
  /** It goes on after what is shown. */
  endsAfter: boolean;
}

export interface SchedulePlaceOptions {
  /** Bookings by night go from noon to noon. */
  nights?: boolean | undefined;
  /** Among days, a time of day counts too. Else an event takes its days whole. */
  exact?: boolean | undefined;
}

/** From where to where an event goes on the line, or `null` when it is on none of the days. */
export function schedulePlace(
  axis: ScheduleAxis,
  event: CalendarEvent,
  { nights = false, exact = false }: SchedulePlaceOptions = {},
): SchedulePlace | null {
  const { scale, zone, start, end, size, bounds } = axis;
  const span = eventSpan(event, zone);
  const { allDay, long, startDate, endDate, startMinute, endMinute } = span;
  const isNights = nights && long;
  // A booking of one day is one of one night.
  const lastDate = isNights && endDate <= startDate ? addDays(startDate, 1) : endDate;
  if (startDate > end || lastDate < start) return null;

  if (scale === "hour") {
    const first = bounds[daysBetween(start, startDate)];
    const last = bounds[daysBetween(start, lastDate)];
    const noon = (date: PlainDate) => momentAt(date, 12, zone);
    const { from, to } = isNights
      ? { from: noon(startDate), to: noon(lastDate) }
      : allDay
        ? { from: first?.open ?? 0, to: last?.close ?? Number.POSITIVE_INFINITY }
        : momentsOf(event, span, zone);
    return {
      from: first ? placeOfMoment(axis, from) : 0,
      to: last ? placeOfMoment(axis, to) : size,
      startsBefore: !first || from < first.open,
      endsAfter: !last || to > last.close,
    };
  }

  const at = (date: PlainDate) => daysBetween(start, date);
  // One that goes over a midnight and is shorter than a day stands on the day it begins, as in a month.
  const [from, to] = isNights
    ? [at(startDate) + 0.5, at(lastDate) + 0.5]
    : exact
      ? [at(startDate) + startMinute / DAY, at(endDate) + endMinute / DAY]
      : [at(startDate), at(long ? endDate : startDate) + 1];
  if (to <= 0 || from >= size) return null;
  return {
    from: Math.max(0, from),
    to: Math.min(size, to),
    startsBefore: from < 0,
    endsAfter: to > size,
  };
}

/** An event as a bar in a row. */
export interface ScheduleBar<Event extends CalendarEvent = CalendarEvent> extends SchedulePlace {
  event: Event;
  /** Which of the row's lanes it is in, from 0. */
  lane: number;
}

export interface ScheduleRowLayout<Event extends CalendarEvent = CalendarEvent> {
  /** In the order to read them. */
  bars: readonly ScheduleBar<Event>[];
  /** At least one, so that an empty row can be hit. */
  lanes: number;
}

export interface ScheduleRowOptions extends SchedulePlaceOptions {
  /** The least length of a bar, so that a finger finds it. */
  least?: number | undefined;
}

const NEAR = 1e-6;

/** Makes a short one long enough, inside the line. */
function withLeast<Place extends SchedulePlace>(place: Place, least: number, size: number): Place {
  if (place.to - place.from >= least) return place;
  const from = Math.max(0, Math.min(place.from, size - least));
  return { ...place, from, to: Math.min(size, from + least) };
}

/** The place of one event, long enough for a finger. */
export function scheduleBar<Event extends CalendarEvent>(
  axis: ScheduleAxis,
  event: Event,
  options: ScheduleRowOptions = {},
): ScheduleBar<Event> | null {
  try {
    const place = schedulePlace(axis, event, options);
    return place && { event, lane: 0, ...withLeast(place, options.least ?? 0, axis.size) };
  } catch {
    // Its times can't be read. The other views say so, and it mustn't take the page with it.
    return null;
  }
}

/** The bars of a row, those at the same time below each other. */
export function scheduleRow<Event extends CalendarEvent>(
  axis: ScheduleAxis,
  events: readonly Event[],
  options: ScheduleRowOptions = {},
): ScheduleRowLayout<Event> {
  const ends: number[] = [];
  const bars = events
    .flatMap((event) => scheduleBar(axis, event, options) ?? [])
    .sort(
      (a, b) =>
        a.from - b.from ||
        b.to - a.to ||
        (a.event.start < b.event.start ? -1 : a.event.start > b.event.start ? 1 : 0) ||
        (a.event.id < b.event.id ? -1 : 1),
    )
    .map((bar) => {
      const free = ends.findIndex((end) => end <= bar.from + NEAR);
      const lane = free < 0 ? ends.length : free;
      ends[lane] = bar.to;
      return { ...bar, lane };
    });
  return { bars, lanes: Math.max(1, ends.length) };
}

/**
 * The lane for one that is on its way over others: the first that is free there, or the last, where it
 * lies on top. So no row grows and shrinks under the pointer.
 */
export function scheduleLane(
  { bars, lanes }: ScheduleRowLayout,
  { from, to }: Pick<SchedulePlace, "from" | "to">,
): number {
  for (let lane = 0; lane < lanes; lane++) {
    const isTaken = bars.some(
      (bar) => bar.lane === lane && bar.from + NEAR < to && from + NEAR < bar.to,
    );
    if (!isTaken) return lane;
  }
  return lanes - 1;
}

/** The first and the last cell that a place touches. */
export function unitsAt(
  { units }: ScheduleAxis,
  { from, to }: Pick<SchedulePlace, "from" | "to">,
): { first: number; last: number } {
  const find = (isAfter: (unit: ScheduleUnit) => boolean) => {
    let low = 0;
    let high = units.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (isAfter(units[middle] as ScheduleUnit)) high = middle;
      else low = middle + 1;
    }
    return low;
  };
  const first = Math.min(
    find((unit) => unit.to > from + NEAR),
    units.length - 1,
  );
  const last = Math.max(first, find((unit) => unit.from >= to - NEAR) - 1);
  return { first, last };
}

/** A booking of whole days is at least one night long. */
export const nightly = <Times extends { start: string; end: string }>(times: Times): Times =>
  isPlainDate(times.start) && times.end <= times.start
    ? { ...times, end: addDays(times.start, 1) }
    : times;

const EPOCH = "1970-01-01";

/** The day at a place, as a number of days since 1970 with its fraction: the same on every scale. */
export function dayAtPlace({ scale, start, size, bounds, zone }: ScheduleAxis, place: number) {
  const inside = Math.min(Math.max(place, 0), size);
  if (scale !== "hour") return daysBetween(EPOCH, start) + inside;
  const index = dayAt(bounds, "from", inside);
  const { open = 0, from = 0 } = bounds[index] ?? {};
  const minute = minuteAt(open, zone) + inside - from;
  return daysBetween(EPOCH, start) + index + Math.min(minute / DAY, 1);
}

/** The place of such a number, or `null` when that day isn't shown. */
export function placeOfDay({ scale, start, size, bounds, zone }: ScheduleAxis, day: number) {
  const inside = day - daysBetween(EPOCH, start);
  if (scale !== "hour") return inside < 0 || inside > size ? null : inside;
  const bound = bounds[Math.floor(inside)];
  if (!bound) return null;
  const minute = (inside - Math.floor(inside)) * DAY - minuteAt(bound.open, zone);
  return bound.from + Math.min(Math.max(minute, 0), (bound.close - bound.open) / MINUTE);
}

/** Whether an event may be on one of the days, by its texts alone: a year of a thousand people is many. */
export function mayBeOn(event: CalendarEvent, start: PlainDate, end: PlainDate): boolean {
  // A moment with another offset can be on the day before or after the one it is written with.
  return (
    event.start.slice(0, 10) <= addDays(end, 1) && event.end.slice(0, 10) >= addDays(start, -1)
  );
}

/** The real minutes of the events with times that fall on these days. */
export function bookedMinutes(
  events: readonly CalendarEvent[],
  { start, end, zone }: Pick<ScheduleAxis, "start" | "end" | "zone">,
): number {
  const low = epochOf(dayBounds(start, zone).start);
  const high = epochOf(dayBounds(end, zone).end);
  let minutes = 0;
  for (const event of events) {
    try {
      const span = eventSpan(event, zone);
      if (span.allDay) continue;
      const { from, to } = momentsOf(event, span, zone);
      minutes += Math.max(0, Math.min(to, high) - Math.max(from, low)) / MINUTE;
    } catch {
      // Its times can't be read.
    }
  }
  return minutes;
}

export interface IsResourceFreeOptions {
  /** Whose midnight and noon count. Default: that of whoever runs it, so name it on a server. */
  timeZone?: TimeZoneId | undefined;
  /** Whole days are nights, from noon to noon, so that leaving and arriving share a day. Default `false`. */
  nights?: boolean | undefined;
}

/**
 * Whether nobody else has the person, the room or the car of an event at that time. For `canDrop` of an
 * EventCalendar, and for the same question on a server. The event itself may be among the others. One
 * whose times can't be read is in nobody's way.
 */
export function isResourceFree(
  event: CalendarEvent,
  events: readonly CalendarEvent[],
  { timeZone = localTimeZone(), nights = false }: IsResourceFreeOptions = {},
): boolean {
  const timesOf = (one: CalendarEvent) => {
    const span = eventSpan(one, timeZone);
    const { startDate, endDate } = span;
    if (!span.allDay) return momentsOf(one, span, timeZone);
    if (!nights) {
      const from = epochOf(dayBounds(startDate, timeZone).start);
      return { from, to: epochOf(dayBounds(endDate, timeZone).end) };
    }
    const last = endDate > startDate ? endDate : addDays(startDate, 1);
    return { from: momentAt(startDate, 12, timeZone), to: momentAt(last, 12, timeZone) };
  };
  if (event.resourceId === undefined) return true;
  const own = timesOf(event);
  return !events.some((other) => {
    if (other.id === event.id || other.resourceId !== event.resourceId) return false;
    if (!mayBeOn(other, event.start.slice(0, 10), addDays(event.end.slice(0, 10), 1))) return false;
    try {
      const { from, to } = timesOf(other);
      return from < own.to && own.from < to;
    } catch {
      return false;
    }
  });
}

/** A row: somebody or something that can be booked, or the head of a group of them. */
export interface ScheduleLine<Resource> {
  resource: Resource;
  /** How many groups it is in. */
  depth: number;
  /** How many a group has, those in the groups inside it too. `null` for one that can be booked. */
  count: number | null;
}

/** Those that can be booked, each with the names of the groups that it is in. */
export function scheduleResources<Resource extends { id: string; label: string }>(
  lines: readonly ScheduleLine<Resource>[],
): { id: string; label: string; group: string | undefined }[] {
  const path: string[] = [];
  return lines.flatMap(({ resource: { id, label }, depth, count }) => {
    path.length = depth;
    if (count === null) return [{ id, label, group: path.join(", ") || undefined }];
    path.push(label);
    return [];
  });
}

interface Nested<Resource> {
  id: string;
  children?: readonly Resource[] | undefined;
}

const leavesOf = <Resource extends Nested<Resource>>({ children }: Resource): number =>
  children?.reduce((sum, child) => sum + (child.children ? leavesOf(child) : 1), 0) ?? 1;

/** The rows from top to bottom, without those of the groups that are folded. */
export function scheduleLines<Resource extends Nested<Resource>>(
  resources: readonly Resource[],
  folded: readonly string[],
  depth = 0,
): ScheduleLine<Resource>[] {
  return resources.flatMap((resource) => {
    const { id, children } = resource;
    if (!children) return [{ resource, depth, count: null }];
    const head = { resource, depth, count: leavesOf(resource) };
    return folded.includes(id)
      ? [head]
      : [head, ...scheduleLines<Resource>(children, folded, depth + 1)];
  });
}
