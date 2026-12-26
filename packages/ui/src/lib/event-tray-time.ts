import { addDays, daysBetween, minutesToTime, type PlainDate } from "./date-utils.js";
import type { EventChange, EventDragItem } from "./event-drag-math.js";
import { type CalendarEvent, eventSpan, eventsOnDay } from "./event-layout.js";
import { type TimeZoneId, toInstant, toWallTime } from "./time-zone.js";

/** Between a list of things without a time and a calendar. Free of React and of the page. */

const DAY = 1440;
const MINUTE = 60_000;
const MORNING = 9 * 60;
/** How long something is that says nothing about it, as in useEventDrag. */
const HOUR = 60;

/** An event without its time, as an item to be put into a calendar again. It is as long as it was. */
export function itemOfEvent<Data>(
  event: CalendarEvent<Data>,
  timeZone: TimeZoneId,
): EventDragItem<Data> {
  const { id, title, resourceId, tone, data } = event;
  const { allDay, startDate, endDate, minutes } = eventSpan(event, timeZone);
  const duration = allDay ? { days: daysBetween(startDate, endDate) + 1 } : minutes;
  return { id, title, duration, resourceId, tone, data };
}

export interface FreeStartOptions {
  timeZone: TimeZoneId;
  /** The present moment: no time is offered that is over. */
  now: number;
  /** A time is a multiple of so many minutes. */
  step: number;
}

/**
 * The first moment of a day at which nothing else is, from nine o'clock or from now on. On a day without
 * room it is the first of them all, whatever else is there. In the last minutes of today it is tomorrow.
 */
export function freeStart(
  events: readonly CalendarEvent[],
  date: PlainDate,
  { duration = HOUR }: Pick<EventDragItem, "duration">,
  { timeZone, now, step }: FreeStartOptions,
): string {
  const up = (minute: number) => Math.ceil(minute / step) * step;
  const [today, time = ""] = toWallTime(now, timeZone).split("T");
  const [hours, rest] = time.split(":").map(Number);
  const next = today === date ? up(Number(hours) * 60 + Number(rest)) : 0;
  // The last time of today is over.
  if (next > up(DAY) - step) {
    return freeStart(events, addDays(date, 1), { duration }, { timeZone, now, step });
  }
  const first = Math.min(Math.max(next, MORNING), up(DAY) - step);
  const minutes = typeof duration === "number" ? duration : 0;

  let at = first;
  // They come in the order in which they begin, but for those of whole days, which take no time here.
  for (const event of eventsOnDay(events, date, timeZone)) {
    const { long, startDate, endDate, startMinute, endMinute } = eventSpan(event, timeZone);
    if (long) continue;
    const from = startDate < date ? 0 : startMinute;
    const to = endDate > date ? DAY : endMinute;
    if (from < at + minutes && to > at) at = up(to);
  }
  const start = at + minutes <= DAY ? at : first;
  return toInstant(`${date}T${minutesToTime(start)}`, timeZone).replace(".000Z", "Z");
}

/** When an item is that begins at a moment, or on a day when it is as long as whole days. */
export function placeAt(
  { duration = HOUR, resourceId }: EventDragItem,
  start: string,
): EventChange {
  if (typeof duration === "object") {
    return { start, end: addDays(start, Math.max(1, duration.days) - 1), resourceId };
  }
  const end = new Date(Date.parse(start) + duration * MINUTE).toISOString();
  return { start, end: end.replace(".000Z", "Z"), resourceId };
}
