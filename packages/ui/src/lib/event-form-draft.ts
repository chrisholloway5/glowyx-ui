/**
 * What an Event Form works on, and the event it gives back. Everything is counted on the event's own
 * clock, in days and times of day. Kept free of "use client".
 */
import {
  addDays,
  daysBetween,
  isPlainDate,
  minutesToTime,
  type PlainDate,
  type PlainTime,
  timeToMinutes,
  type Weekday,
} from "./date-utils.js";
import type { CalendarEvent } from "./event-layout.js";
import { formatRecurrence, parseRecurrence, type RecurrenceRule } from "./recurrence.js";
import { isSameRule, moveRule, weekdayOf } from "./recurrence-choices.js";
import { splitRecurrence } from "./recurrence-split.js";
import { type TimeZoneId, toInstant, toWallTime } from "./time-zone.js";

/** An event of a calendar with what only its form shows. A new one has no `id`. */
export interface EventFormEvent<Data = unknown>
  extends Omit<CalendarEvent<Data>, "id" | "title" | "end"> {
  id?: string | undefined;
  title?: string | undefined;
  /** Default: as long after the start as the form's `defaultMinutes` says. */
  end?: string | undefined;
  /** How it repeats, as the text of iCalendar: "FREQ=WEEKLY;BYDAY=TH". `null` is never. */
  rule?: string | null | undefined;
  /** The first time of the whole series, written as `start`. Default: `start`, so that this one is the first. */
  seriesStart?: string | undefined;
  /** The zone whose clock it keeps. Default: the calendar's. */
  timeZone?: TimeZoneId | undefined;
  place?: string | undefined;
  notes?: string | undefined;
  /** How many minutes before it somebody is told. With a list, also an empty one, the form has a row for it. */
  reminders?: readonly number[] | undefined;
}

/** What a change to an event that repeats is for. */
export type RepeatScope = "this" | "following" | "all";

/** A point on the event's clock. The time stays while the event is all day. */
export interface EventMoment {
  day: PlainDate;
  time: PlainTime;
}

export interface EventDraft {
  title: string;
  allDay: boolean;
  start: EventMoment;
  /** For an all-day event its last day. */
  end: EventMoment;
  /** Whose clock `start` and `end` are read from. */
  timeZone: TimeZoneId;
  /** Its times are moments. Without that they stay the same in every zone. */
  zoned: boolean;
  rule: string | null;
  calendarId: string;
  place: string;
  notes: string;
  /** Minutes, or `null` for none. */
  reminder: number | null;
}

const isWall = (text: string) => /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(text);
const isMoment = (text: string) => !isPlainDate(text) && !isWall(text);

const momentOf = (wall: string): EventMoment => ({
  day: wall.slice(0, 10),
  time: wall.slice(11, 16) || "00:00",
});
export const wallOf = ({ day, time }: EventMoment) => `${day}T${time}`;

/** So many minutes later, on a clock that nobody changes. */
export function later({ day, time }: EventMoment, minutes: number): EventMoment {
  const total = timeToMinutes(time) + minutes;
  const days = Math.floor(total / 1440);
  return { day: addDays(day, days), time: minutesToTime(total - days * 1440) };
}

const minutesBetween = (from: EventMoment, to: EventMoment) =>
  daysBetween(from.day, to.day) * 1440 + timeToMinutes(to.time) - timeToMinutes(from.time);

const readAt = (text: string, zone: TimeZoneId) =>
  momentOf(isMoment(text) ? toWallTime(text, zone) : text);

/** The calendar around the form. */
export interface EventFormAround {
  timeZone: TimeZoneId;
  /** Somebody has said so, and it isn't only the reader's own: hours of a new event are moments then. */
  zoned: boolean;
}

export function draftOf(
  event: EventFormEvent,
  { timeZone, zoned }: EventFormAround,
  defaultMinutes: number,
): EventDraft {
  const allDay = isPlainDate(event.start);
  const zone = event.timeZone ?? timeZone;
  const start = readAt(event.start, zone);
  // An all-day event gets its hours when somebody wants some.
  if (allDay) start.time = "09:00";
  const usual = later(start, defaultMinutes);
  const end = event.end === undefined ? usual : readAt(event.end, zone);
  if (allDay) end.time = usual.time;
  return {
    title: event.title ?? "",
    allDay,
    start,
    end,
    timeZone: zone,
    zoned: allDay ? zoned || event.timeZone !== undefined : isMoment(event.start),
    rule: event.rule || null,
    calendarId: event.calendarId ?? "",
    place: event.place ?? "",
    notes: event.notes ?? "",
    reminder: event.reminders?.[0] ?? null,
  };
}

/** The zone in which the end of a rule is written, for hours that are moments. */
export const ruleZoneOf = ({ zoned, allDay, timeZone }: EventDraft): TimeZoneId | undefined =>
  zoned && !allDay ? timeZone : undefined;

const readRule = (text: string, timeZone: TimeZoneId | undefined): RecurrenceRule | null => {
  const rule = parseRecurrence(text, { timeZone });
  return "unsupported" in rule ? null : rule;
};

/** The rule for another day. One that isn't understood, or didn't come from the day, stays as it is. */
function movedRule(text: string, timeZone: TimeZoneId | undefined, from: PlainDate, to: PlainDate) {
  const rule = readRule(text, timeZone);
  const moved = rule && moveRule(rule, from, to);
  return moved && moved !== rule ? formatRecurrence(moved, { timeZone }) : text;
}

/** Takes the end along, so that the event stays as long as it is, and the rule. */
export function withStart(draft: EventDraft, start: EventMoment): EventDraft {
  const end = later(draft.end, minutesBetween(draft.start, start));
  const rule = draft.rule && movedRule(draft.rule, ruleZoneOf(draft), draft.start.day, start.day);
  return { ...draft, start, end, rule };
}

/** The end of a rule is written as its event is, as a day or as a moment, and stays on its day. */
function withRuleOf(before: EventDraft, draft: EventDraft): EventDraft {
  const rule = before.rule ? readRule(before.rule, ruleZoneOf(before)) : null;
  const zone = ruleZoneOf(draft);
  if (!rule?.until || zone === ruleZoneOf(before)) return draft;
  return { ...draft, rule: formatRecurrence(rule, { timeZone: zone }) };
}

/** Switches between days and times. What the other one says is kept. */
export function withAllDay(draft: EventDraft, allDay: boolean): EventDraft {
  const { start, end } = draft;
  // One that is over at midnight isn't on the day that begins then.
  const isOverAtMidnight = allDay && end.time === "00:00" && end.day > start.day;
  const isEmpty = !allDay && minutesBetween(start, end) <= 0;
  const day = addDays(end.day, isOverAtMidnight ? -1 : isEmpty ? 1 : 0);
  return withRuleOf(draft, { ...draft, allDay, end: { ...end, day } });
}

/** The same times on the clock of another zone. */
export const withTimeZone = (draft: EventDraft, timeZone: TimeZoneId): EventDraft =>
  withRuleOf(draft, { ...draft, timeZone });

/** Whether it is over before it begins. */
export const isBackwards = ({ allDay, start, end }: EventDraft) =>
  allDay ? end.day < start.day : minutesBetween(start, end) < 0;

/** The clock that an event had before anything was changed. */
const clockOf = (event: EventFormEvent, { timeZone }: EventFormAround): TimeZoneId =>
  event.timeZone ?? timeZone;

/** The day on which this date of the event was, before anything was changed. */
export const occurrenceOf = (event: EventFormEvent, place: EventFormAround): PlainDate =>
  readAt(event.start, clockOf(event, place)).day;

/** The first day of the whole series, before anything was changed. */
const firstDayOf = (event: EventFormEvent, place: EventFormAround): PlainDate =>
  readAt(event.seriesStart ?? event.start, clockOf(event, place)).day;

/** The days of a rule that names several of a week. Moving one of them moves none of the others. */
function severalDaysOf(draft: EventDraft): readonly Weekday[] | null {
  const { weekdays = [] } = (draft.rule && readRule(draft.rule, ruleZoneOf(draft))) || {};
  return weekdays.length > 1 ? weekdays : null;
}

/** Whether this date was moved to another day of the week. */
const isMoved = (event: EventFormEvent, draft: EventDraft, place: EventFormAround) =>
  daysBetween(occurrenceOf(event, place), draft.start.day) % 7 !== 0;

/** The rule was changed by somebody, and hasn't only moved along with its date. */
function isRuleChanged(event: EventFormEvent, draft: EventDraft, place: EventFormAround): boolean {
  if (event.rule === draft.rule) return false;
  if (!event.rule || !draft.rule) return true;
  const before = readRule(event.rule, isMoment(event.start) ? clockOf(event, place) : undefined);
  const now = readRule(draft.rule, ruleZoneOf(draft));
  const { day } = draft.start;
  return (
    !before || !now || !isSameRule(moveRule(before, occurrenceOf(event, place), day), now, day)
  );
}

/** What a change can be for. One date can't have a rule of its own, and before the first there is nothing. */
export function scopesOf(
  event: EventFormEvent,
  draft: EventDraft,
  place: EventFormAround,
): RepeatScope[] {
  if (!event.rule) return [];
  const isFirst = firstDayOf(event, place) >= occurrenceOf(event, place);
  const isChanged = isRuleChanged(event, draft, place);
  const scopes: RepeatScope[] = isChanged ? [] : ["this"];
  if (!isFirst && readRule(event.rule, undefined)) scopes.push("following");
  // Every Monday and Thursday stays that, wherever one of the Thursdays goes.
  const isOneOfSeveral = !isFirst && !isChanged && isMoved(event, draft, place);
  if (!isOneOfSeveral || !severalDaysOf(draft)) scopes.push("all");
  return scopes;
}

/** An event to save, with what else has to be saved for it. */
export interface EventFormResult<Data = unknown> {
  event: EventFormEvent<Data> & { title: string; end: string };
  /** `null` for an event that didn't repeat. */
  scope: RepeatScope | null;
  /** The date that was opened, before the change. With "this", the series leaves this day out. */
  occurrence: PlainDate;
  /** With "following", the rule of the old series, which ends the day before. `event` is a new one then. */
  before: string | null;
}

/** Puts the draft into the form of the event it came from: days, times without a zone, or moments. */
export function resultOf<Data>(
  event: EventFormEvent<Data>,
  draft: EventDraft,
  scope: RepeatScope | null,
  place: EventFormAround,
): EventFormResult<Data> {
  const { allDay, zoned, timeZone } = draft;
  const occurrence = occurrenceOf(event, place);
  const { seriesStart = event.start, reminders, ...rest } = event;
  /** With "all" it is the first of the series that is saved. It moves by as many days as this one has. */
  let shift = scope === "all" ? daysBetween(occurrence, firstDayOf(event, place)) : 0;
  const several = shift === 0 ? null : severalDaysOf(draft);
  if (several && isMoved(event, draft, place)) {
    // Not with several days in a week: it begins on the first that the rule names now.
    let first = firstDayOf(event, place);
    while (!several.includes(weekdayOf(first))) first = addDays(first, 1);
    shift = daysBetween(draft.start.day, first);
  }
  const write = (moment: EventMoment, before: string | undefined) => {
    const at = { ...moment, day: addDays(moment.day, shift) };
    if (allDay) return at.day;
    if (!zoned) return wallOf(at);
    // The hour that comes twice: what nobody has touched stays the one it was.
    const isSame = before && isMoment(before) && toWallTime(before, timeZone) === wallOf(at);
    return isSame ? before : toInstant(wallOf(at), timeZone);
  };

  let rule = scope === "this" ? null : draft.rule;
  let before: string | null = null;
  if (scope === "following" && event.rule) {
    // The old series keeps its clock.
    const zone = clockOf(event, place);
    const cut = splitRecurrence(event.rule, { start: seriesStart, at: occurrence, timeZone: zone });
    before = cut?.before ?? null;
    // Untouched, it goes on for as often as it had left. One that was changed says so itself.
    const left = cut && readRule(cut.after, isMoment(event.start) ? zone : undefined);
    if (left && !isRuleChanged(event, draft, place)) {
      const moved = moveRule(left, occurrence, draft.start.day);
      rule = formatRecurrence(moved, { timeZone: ruleZoneOf(draft) });
    }
  }
  const text = (name: "place" | "notes") => {
    const written = draft[name].trim();
    return written || event[name] ? { [name]: written } : {};
  };
  return {
    event: {
      ...rest,
      title: draft.title.trim(),
      start: write(draft.start, scope === "all" ? seriesStart : event.start),
      end: write(draft.end, event.end),
      rule,
      ...(draft.calendarId && { calendarId: draft.calendarId }),
      ...((event.timeZone || timeZone !== place.timeZone) && { timeZone }),
      ...text("place"),
      ...text("notes"),
      ...(reminders && {
        reminders: [...(draft.reminder === null ? [] : [draft.reminder]), ...reminders.slice(1)],
      }),
    },
    scope,
    occurrence,
    before,
  };
}
