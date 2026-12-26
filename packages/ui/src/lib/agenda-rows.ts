import {
  addDays,
  clampDate,
  daysBetween,
  type PlainDate,
  startOfWeek,
  type Weekday,
} from "./date-utils.js";
import { type CalendarEvent, type EventSpan, eventSpan, eventsOnDay } from "./event-layout.js";
import { epochOf, type TimeZoneId, toInstant } from "./time-zone.js";

/** Which events stand under which day of a list, and what of them is over. Free of React. */

export interface AgendaOptions {
  /** The first and the last day of the list. */
  start: PlainDate;
  end: PlainDate;
  timeZone: TimeZoneId;
  /** It has a place in the list also without events. `null` while nobody knows it. */
  today: PlainDate | null;
  /** The time in milliseconds, for what is over. */
  now: number | null;
  /** Every day has a place, also without events. Default `false`. */
  showEmptyDays?: boolean | undefined;
  /** Only so many rows, from the first that isn't over. */
  limit?: number | undefined;
  /** A long event stands under each of its days. Default `true`, and `false` with a `limit`. */
  repeatLong?: boolean | undefined;
}

/** An event under a day. */
export interface AgendaRow<Event extends CalendarEvent = CalendarEvent> {
  event: Event;
  span: EventSpan;
  /** Which of its days this is, from 1. */
  day: number;
  /** How many it has. One of some hours has one, also when it goes on past midnight. */
  days: number;
  /** It began before the first day of the list, and stands on that day. */
  isSince: boolean;
  /** It has several days and stands here for all of them. */
  isWhole: boolean;
  /** Of an event that stands under each of its days, only this day counts. `null` without a `now`. */
  state: "over" | "now" | "next" | null;
}

export interface AgendaDay<Event extends CalendarEvent = CalendarEvent> {
  date: PlainDate;
  /** What is all day and longer first, then by start. */
  rows: AgendaRow<Event>[];
  /** Before which row the line for now stands: between what has begun today and what comes. */
  line: number | null;
}

export interface AgendaWeek<Event extends CalendarEvent = CalendarEvent> {
  start: PlainDate;
  end: PlainDate;
  days: AgendaDay<Event>[];
}

const MINUTE = 60_000;
const hasZone = /(Z|[+-]\d\d:\d\d)$/i;

/** What of an event is over at a time, or of one of its days when it stands under each of them. */
function stateOf(
  event: CalendarEvent,
  span: EventSpan,
  { timeZone, today, now }: AgendaOptions,
  date: PlainDate | null,
): AgendaRow["state"] {
  if (now === null || today === null) return null;
  if (date && date !== today) return date < today ? "over" : "next";
  const { allDay, startDate, endDate, minutes } = span;
  if (allDay) return endDate < today ? "over" : startDate > today ? "next" : "now";
  // By the moments: on the wall one hour in October comes twice.
  const { start } = event;
  const begin = epochOf(hasZone.test(start) ? start : toInstant(start, timeZone));
  return begin + minutes * MINUTE <= now ? "over" : begin > now ? "next" : "now";
}

/**
 * The days of a list with the events that stand under them. An event of a day and longer is under each
 * of its days, one of some hours under the day it begins on, and what began before the list is under
 * its first day. An event that can't be read is left out.
 */
export function agendaDays<Event extends CalendarEvent>(
  events: readonly Event[],
  options: AgendaOptions,
): AgendaDay<Event>[] {
  const { start, end, timeZone, today, showEmptyDays = false, limit } = options;
  const { repeatLong = limit === undefined } = options;

  const on = new Map<PlainDate, Event[]>();
  const add = (date: PlainDate, event: Event) => {
    const others = on.get(date);
    if (others) others.push(event);
    else on.set(date, [event]);
  };
  const unread: Event[] = [];
  for (const event of events) {
    let span: EventSpan;
    try {
      span = eventSpan(event, timeZone);
    } catch {
      unread.push(event);
      continue;
    }
    const { startDate, endDate, long } = span;
    if (startDate > end || endDate < start) continue;
    const first = clampDate(startDate, start);
    const until = long && repeatLong ? clampDate(endDate, null, end) : first;
    for (let date = first; date <= until; date = addDays(date, 1)) add(date, event);
  }
  // It says which they are, and that a zone is unknown.
  eventsOnDay(unread, start, timeZone);

  const rowOf = (event: Event, date: PlainDate): AgendaRow<Event> => {
    const span = eventSpan(event, timeZone);
    const { startDate, endDate, long } = span;
    const days = long ? daysBetween(startDate, endDate) + 1 : 1;
    const isWhole = days > 1 && !repeatLong;
    return {
      ...{ event, span, days, isWhole },
      day: long ? daysBetween(startDate, date) + 1 : 1,
      isSince: startDate < start && date === start,
      state: stateOf(event, span, options, days > 1 && !isWhole ? date : null),
    };
  };

  const list: AgendaDay<Event>[] = [];
  let room = limit === undefined ? Number.POSITIVE_INFINITY : Math.max(0, Math.trunc(limit) || 0);
  for (let date = start; date <= end; date = addDays(date, 1)) {
    let rows = eventsOnDay(on.get(date) ?? [], date, timeZone).map((event) => rowOf(event, date));
    if (limit !== undefined) {
      rows = rows.filter(({ state }) => state !== "over").slice(0, room);
      room -= rows.length;
    }
    const isAsked = showEmptyDays && room > 0;
    if (rows.length === 0 && date !== today && !isAsked) continue;
    const hours = rows.filter(({ span }) => !span.long);
    const begun = hours.filter(({ state }) => state === "over" || state === "now").length;
    const line = date === today && begun > 0 ? rows.length - hours.length + begun : null;
    list.push({ date, rows, line });
  }
  return list;
}

/** The same days by the week they are in. */
export function agendaWeeks<Event extends CalendarEvent>(
  days: readonly AgendaDay<Event>[],
  weekStartsOn: Weekday,
): AgendaWeek<Event>[] {
  const weeks: AgendaWeek<Event>[] = [];
  for (const day of days) {
    const start = startOfWeek(day.date, weekStartsOn);
    const last = weeks.at(-1);
    if (last?.start === start) last.days.push(day);
    else weeks.push({ start, end: addDays(start, 6), days: [day] });
  }
  return weeks;
}
