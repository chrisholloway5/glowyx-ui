import { formatDate, formatTimeOfDay, type HourCycle } from "./date-format.js";
import { minutesToTime, type PlainDate } from "./date-utils.js";
import { type CalendarEvent, eventSpan } from "./event-layout.js";
import type { TimeZoneId } from "./time-zone.js";

export interface EventTimeTextOptions {
  timeZone: TimeZoneId;
  locale?: Intl.LocalesArgument | undefined;
  hourCycle?: HourCycle | undefined;
  /** "all day". */
  allDay: string;
  /** "12:00 to 13:00". */
  range: (start: string, end: string) => string;
}

/** The time of an event for a small space: "12:00", or an empty text when it is all day. */
export function eventStartText(
  event: CalendarEvent,
  { timeZone, locale, hourCycle }: Omit<EventTimeTextOptions, "allDay" | "range">,
): string {
  const { allDay, startMinute } = eventSpan(event, timeZone);
  return allDay ? "" : formatTimeOfDay(minutesToTime(startMinute), { locale, hourCycle });
}

/**
 * When an event is, for somebody who hears it: "Thursday 24 December, 12:00 to 13:00", and for one of
 * several days "Thursday 24 December to Saturday 26 December".
 */
export function eventTimeText(event: CalendarEvent, options: EventTimeTextOptions): string {
  const { timeZone, locale, hourCycle, allDay, range } = options;
  const span = eventSpan(event, timeZone);
  const day = (date: PlainDate) =>
    formatDate(date, { locale, parts: { weekday: "long", day: "numeric", month: "long" } });
  const time = (minute: number) => formatTimeOfDay(minutesToTime(minute), { locale, hourCycle });
  const { startDate, endDate, startMinute, endMinute } = span;
  if (span.allDay) {
    return startDate === endDate
      ? `${day(startDate)}, ${allDay}`
      : range(day(startDate), day(endDate));
  }
  if (startDate !== endDate) {
    return range(`${day(startDate)}, ${time(startMinute)}`, `${day(endDate)}, ${time(endMinute)}`);
  }
  const times =
    startMinute === endMinute ? time(startMinute) : range(time(startMinute), time(endMinute));
  return `${day(startDate)}, ${times}`;
}
