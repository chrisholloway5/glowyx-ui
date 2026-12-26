import {
  addDays,
  clampDate,
  compareDates,
  daysBetween,
  minutesToTime,
  type PlainDate,
  type PlainDateTime,
} from "./date-utils.js";
import { type CalendarEvent, eventSpan } from "./event-layout.js";
import { epochOf, type TimeZoneId, toInstant, toWallTime } from "./time-zone.js";

/** Where an event comes to stand when it is moved, stretched or drawn. Free of React and of the page. */

/**
 * A piece of a calendar in which events can be put down: a day, or some hours of one. A column of 24
 * hours can be one slot or many small ones.
 */
export interface EventSlot {
  /** The day, such as "2026-12-24". */
  date: PlainDate;
  /** The minute since midnight at which it begins. Without this and `endMinute` it is a whole day. */
  startMinute?: number | undefined;
  /** The minute since midnight at which it ends, 1440 for the midnight after it. */
  endMinute?: number | undefined;
  /**
   * An event that comes here from the hours loses its times. In a day without it, as in a month, an
   * event keeps them. Default `false`.
   */
  allDay?: boolean | undefined;
  /** The person, room or machine whose place this is. */
  resourceId?: string | undefined;
  /** Which way its minutes run. Default `"vertical"`. */
  orientation?: "vertical" | "horizontal" | undefined;
}

/** When an event is to be, in the form its own `start` and `end` have. */
export interface EventChange {
  start: string;
  end: string;
  resourceId?: string | undefined;
}

/** Something without a time that can be put into a calendar. */
export interface EventDragItem<Data = unknown> {
  id: string;
  title: string;
  /** Minutes, or whole days: `{ days: 2 }`. Default 60. */
  duration?: number | { days: number } | undefined;
  resourceId?: string | undefined;
  tone?: CalendarEvent["tone"] | undefined;
  data?: Data | undefined;
}

/** A slot, and the minute of its day that is meant. `null` in a slot without hours. */
export interface EventSpot {
  slot: EventSlot;
  minute: number | null;
}

export type EventStep = "up" | "down" | "back" | "forward";

export interface EventDragRules {
  /** Starts and ends are put on multiples of so many minutes. */
  snap: number;
  zone: TimeZoneId;
}

const DAY = 1440;
const MINUTE = 60_000;
/** Where something without a time begins when it is put on a day. */
const MORNING = 9 * 60;
const HOUR = 60;

type HoursSlot = EventSlot & { startMinute: number; endMinute: number };
const hasHours = (slot: EventSlot): slot is HoursSlot =>
  slot.startMinute !== undefined && slot.endMinute !== undefined;

const down = (minute: number, snap: number) => Math.floor(minute / snap) * snap;
const up = (minute: number, snap: number) => Math.ceil(minute / snap) * snap;
const near = (minute: number, snap: number) => Math.round(minute / snap) * snap;

/** The time so many minutes after the midnight of a day, also on a day before or after it. */
const wallAt = (date: PlainDate, minute: number): PlainDateTime =>
  `${addDays(date, Math.floor(minute / DAY))}T${minutesToTime(minute)}`;

const isFloating = (text: string) => !/(?:Z|[+-]\d\d:\d\d)$/i.test(text);
const momentOf = (text: string, zone: TimeZoneId) =>
  epochOf(isFloating(text) ? toInstant(text, zone) : text);

/** A moment as a text, without a zone where the event has none. */
const write = (ms: number, floating: boolean, zone: TimeZoneId) =>
  floating ? toWallTime(ms, zone) : new Date(ms).toISOString().replace(".000Z", "Z");

/** From a time on the wall on, so many real minutes. */
function timed(wall: PlainDateTime, minutes: number, floating: boolean, zone: TimeZoneId) {
  // A time that the clocks leave out becomes the one an hour later.
  const from = epochOf(toInstant(wall, zone));
  const start = write(from, floating, zone);
  let end = write(from + minutes * MINUTE, floating, zone);
  // In the hour that comes twice, the end can read earlier than the start.
  if (floating && minutes > 0 && end <= start) {
    end = new Date(Date.parse(`${start}Z`) + minutes * MINUTE).toISOString().slice(0, 16);
  }
  return { start, end };
}

/** The event moved from under one spot to under another. It keeps its real length. */
export function moveEvent(
  event: CalendarEvent,
  from: EventSpot,
  to: EventSpot,
  { snap, zone }: EventDragRules,
): EventChange {
  const span = eventSpan(event, zone);
  const resourceId = to.slot.resourceId ?? event.resourceId;
  const days = daysBetween(from.slot.date, to.slot.date);
  const floating = !span.allDay && isFloating(event.start);

  if (to.minute === null) {
    if (to.slot.allDay && from.minute !== null && !span.long) {
      return { start: to.slot.date, end: to.slot.date, resourceId };
    }
    if (days === 0) return { start: event.start, end: event.end, resourceId };
    const start = addDays(span.startDate, days);
    return span.allDay
      ? { start, end: addDays(span.endDate, days), resourceId }
      : { ...timed(wallAt(start, span.startMinute), span.minutes, floating, zone), resourceId };
  }

  // A bar from above the hours comes down under the pointer.
  if (from.minute === null) {
    const wall = wallAt(to.slot.date, down(to.minute, snap));
    return { ...timed(wall, span.allDay ? HOUR : span.minutes, floating, zone), resourceId };
  }

  const by = to.minute - from.minute;
  // A hand that shakes on the way to another day mustn't make 10:15 out of 10:07.
  if (days === 0 && Math.abs(by) < snap / 2) {
    return { start: event.start, end: event.end, resourceId };
  }
  const place = span.startMinute + daysBetween(from.slot.date, span.startDate) * DAY;
  const wanted = Math.abs(by) < snap / 2 ? place : near(place + by, snap);
  // Taken by its lower half and pulled up, it stops at the top and doesn't begin the day before.
  const minute = place >= 0 ? Math.max(0, wanted) : wanted;
  return {
    ...timed(wallAt(to.slot.date, minute), span.minutes, floating, zone),
    resourceId,
  };
}

/** The event with one end at a spot, or `null` where that end can't be. It is never turned round. */
export function resizeEvent(
  event: CalendarEvent,
  edge: "start" | "end",
  to: EventSpot,
  { snap, zone }: EventDragRules,
): EventChange | null {
  const span = eventSpan(event, zone);
  const { resourceId } = event;
  const { date, allDay } = to.slot;
  if (span.allDay) {
    const day = to.minute === null ? date : addDays(date, Math.floor(to.minute / DAY));
    return edge === "start"
      ? { start: clampDate(day, null, span.endDate), end: event.end, resourceId }
      : { start: event.start, end: clampDate(day, span.startDate), resourceId };
  }
  // The row above the hours says nothing about a time.
  if (to.minute === null && allDay && !span.long) return null;

  const minute =
    to.minute === null
      ? edge === "start"
        ? span.startMinute
        : span.endMinute
      : near(to.minute, snap);
  const at = epochOf(toInstant(wallAt(date, minute), zone));
  const floating = isFloating(event.start);
  const first = momentOf(event.start, zone);
  const last = first + span.minutes * MINUTE;
  return edge === "start"
    ? {
        start: write(Math.min(at, last - snap * MINUTE), floating, zone),
        end: event.end,
        resourceId,
      }
    : {
        start: event.start,
        end: write(Math.max(at, first + snap * MINUTE), floating, zone),
        resourceId,
      };
}

/** A new event from one spot to another, whichever comes first. `null` where the two don't go together. */
export function drawEvent(
  from: EventSpot,
  to: EventSpot,
  { snap, zone }: EventDragRules,
): EventChange | null {
  const { date, resourceId } = from.slot;
  if (from.minute === null) {
    const [start, end] = [date, to.slot.date].sort(compareDates) as [string, string];
    return { start, end, resourceId };
  }
  if (to.minute === null) return null;
  // Down a column, a hand that slips into the next day still draws on this one.
  const days = from.slot.orientation === "horizontal" ? daysBetween(date, to.slot.date) : 0;
  const other = to.minute + days * DAY;
  const first = down(Math.min(from.minute, other), snap);
  const last = Math.max(up(Math.max(from.minute, other), snap), first + snap);
  const at = (minute: number) => write(epochOf(toInstant(wallAt(date, minute), zone)), false, zone);
  return { start: at(first), end: at(last), resourceId };
}

/** An item put down at a spot, or `null` where it can't be: whole days among the hours. */
export function placeItem(
  item: EventDragItem,
  { slot, minute }: EventSpot,
  { snap, zone }: EventDragRules,
): EventChange | null {
  const { duration = HOUR } = item;
  const resourceId = slot.resourceId ?? item.resourceId;
  const { date } = slot;
  if (typeof duration === "object") {
    return minute === null
      ? { start: date, end: addDays(date, Math.max(1, duration.days) - 1), resourceId }
      : null;
  }
  if (slot.allDay) return { start: date, end: date, resourceId };
  const wall = wallAt(date, minute === null ? MORNING : down(minute, snap));
  return { ...timed(wall, duration, false, zone), resourceId };
}

const isSamePlace = (a: EventSlot, b: EventSlot) =>
  a.date === b.date && a.resourceId === b.resourceId;

/** The hours that are shown of one day for one person. */
function hoursAt(slots: readonly EventSlot[], place: EventSlot) {
  const own = slots.filter(hasHours).filter((slot) => isSamePlace(slot, place));
  if (own.length === 0) return null;
  const low = Math.min(...own.map((slot) => slot.startMinute));
  const high = Math.max(...own.map((slot) => slot.endMinute));
  return {
    low,
    high,
    spot: (minute: number): EventSpot => ({
      slot:
        own.find((slot) => slot.startMinute <= minute && minute < slot.endMinute) ??
        (own[0] as EventSlot),
      minute,
    }),
  };
}

const inDay = (hours: NonNullable<ReturnType<typeof hoursAt>>, snap: number) =>
  hours.spot(Math.max(hours.low, Math.min(MORNING, hours.high - snap)));

/**
 * One step with an arrow key, `back` and `forward` in the direction of reading. `null` where it goes
 * no further. It goes by what the slots say and not by where they stand, so the order of columns and
 * rows is that in the page.
 */
export function stepSpot(
  slots: readonly EventSlot[],
  { slot, minute }: EventSpot,
  step: EventStep,
  snap: number,
): EventSpot | null {
  const by = step === "down" || step === "forward" ? 1 : -1;
  const isUpright = step === "up" || step === "down";

  if (minute !== null) {
    const hours = hoursAt(slots, slot);
    if (!hours) return null;
    if (isUpright === (slot.orientation !== "horizontal")) {
      const next = by > 0 ? down(minute, snap) + snap : up(minute, snap) - snap;
      // One that stands outside the hours that are shown can only come in.
      if (by > 0 ? next < hours.high || minute < hours.low : next >= hours.low) {
        return hours.spot(next);
      }
      const above = slots.find(
        (other) => !hasHours(other) && other.allDay && isSamePlace(other, slot),
      );
      return by < 0 && isUpright && above ? { slot: above, minute: null } : null;
    }
    const columns: EventSlot[] = [];
    for (const other of slots.filter(hasHours)) {
      if (!columns.some((column) => isSamePlace(column, other))) columns.push(other);
    }
    const next = columns[columns.findIndex((column) => isSamePlace(column, slot)) + by];
    return next ? (hoursAt(slots, next)?.spot(minute) ?? null) : null;
  }

  const days = slots.filter((other) => !hasHours(other) && !other.allDay === !slot.allDay);
  const dates = [...new Set(days.map(({ date }) => date))].sort(compareDates);
  const people = [...new Set(days.map(({ resourceId }) => resourceId))];
  const find = (date: PlainDate | undefined, resourceId: string | undefined) => {
    const found = days.find((other) => other.date === date && other.resourceId === resourceId);
    return found ? { slot: found, minute: null } : null;
  };
  // A row of people for one day goes sideways from one to the next, a table of both goes up and down.
  if (people.length > 1 && isUpright === dates.length > 1) {
    const next = people.indexOf(slot.resourceId) + by;
    if (next >= 0 && next < people.length) return find(slot.date, people[next]);
  } else if (!isUpright) {
    return find(dates[dates.indexOf(slot.date) + by], slot.resourceId);
  } else {
    const week = find(addDays(slot.date, by * 7), slot.resourceId);
    if (week) return week;
  }
  const below = step === "down" && slot.allDay ? hoursAt(slots, slot) : null;
  return below && inDay(below, snap);
}

/** The spot at which an event begins, or the first that is shown of it. `null` when none is. */
export function spotOf(
  slots: readonly EventSlot[],
  event: CalendarEvent,
  zone: TimeZoneId,
): EventSpot | null {
  const { long, startDate, endDate, startMinute } = eventSpan(event, zone);
  const own = slots.filter(
    ({ date, resourceId }) =>
      date >= startDate &&
      date <= endDate &&
      (resourceId === undefined || resourceId === event.resourceId),
  );
  const day = own.find((slot) => !hasHours(slot) && (long || !slot.allDay));
  const hours = own.find(hasHours);
  if (hours && !(long && day)) {
    const minute = startMinute + daysBetween(hours.date, startDate) * DAY;
    return hoursAt(slots, hours)?.spot(minute) ?? null;
  }
  return day ? { slot: day, minute: null } : null;
}

/** Where something from outside comes in by keyboard: on today when it is shown, else on the first day. */
export function firstSpot(
  slots: readonly EventSlot[],
  item: EventDragItem,
  today: PlainDate,
  snap: number,
): EventSpot | null {
  const isWhole = typeof item.duration === "object";
  const fitting = slots.filter((slot) => (isWhole ? !hasHours(slot) : hasHours(slot)));
  const usable = fitting.length > 0 ? fitting : slots.filter((slot) => !hasHours(slot));
  const slot = usable.find(({ date }) => date === today) ?? usable[0];
  if (!slot) return null;
  const hours = hasHours(slot) ? hoursAt(slots, slot) : null;
  return hours ? inDay(hours, snap) : { slot, minute: null };
}

/** The event with its end a step further on or back, or `null` at a limit. */
export function stretchEvent(
  slots: readonly EventSlot[],
  event: CalendarEvent,
  { slot, minute }: EventSpot,
  step: EventStep,
  rules: EventDragRules,
): EventChange | null {
  const { snap, zone } = rules;
  const { startDate, endDate, startMinute, endMinute } = eventSpan(event, zone);
  const by = step === "down" || step === "forward" ? 1 : -1;
  const isUpright = step === "up" || step === "down";
  if (minute === null) {
    const date = addDays(endDate, by * (isUpright ? 7 : 1));
    const isShown = slots.some((other) => !hasHours(other) && other.date === date);
    if (date < startDate || (by > 0 && !isShown)) return null;
    return resizeEvent(event, "end", { slot: { ...slot, date }, minute: null }, rules);
  }
  if (isUpright === (slot.orientation === "horizontal")) return null;
  const end = endMinute + daysBetween(slot.date, endDate) * DAY;
  const next = by > 0 ? down(end, snap) + snap : up(end, snap) - snap;
  const start = startMinute + daysBetween(slot.date, startDate) * DAY;
  if (next <= start || (by > 0 && next > (hoursAt(slots, slot)?.high ?? 0))) return null;
  return resizeEvent(event, "end", { slot, minute: next }, rules);
}
