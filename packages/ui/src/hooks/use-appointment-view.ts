"use client";

import { useState } from "react";
import type { ReadSlot, SlotLike } from "../lib/appointment-days.js";
import {
  addDays,
  clampDate,
  daysOfMonth,
  monthOf,
  type PlainDate,
  type PlainMonth,
  startOfWeek,
  type Weekday,
} from "../lib/date-utils.js";
import {
  type AppointmentMonth,
  type UseAppointmentSlotsOptions,
  useAppointmentSlots,
} from "./use-appointment-slots.js";
import type { DateCalendarSystem } from "./use-date-settings.js";

/** Days in a row, with both ends. */
export interface AppointmentSpan {
  start: PlainDate;
  end: PlainDate;
}

type Known = "loading" | "ready" | "error";

export interface UseAppointmentViewOptions<Slot extends SlotLike>
  extends Omit<UseAppointmentSlotsOptions<Slot>, "wanted"> {
  /** The time in milliseconds: what has begun by then can't be booked. `null` while nobody knows it. */
  now: number | null;
  today: PlainDate | null;
  /** The day of the chosen time in the zone. When it changes, that day opens. */
  chosenDay: PlainDate | null;
  /** How much is in view at a time. */
  unit: "month" | "week";
  weekStartsOn: Weekday;
  system?: DateCalendarSystem | undefined;
  min?: PlainDate | undefined;
  max?: PlainDate | undefined;
}

export interface AppointmentView<Slot extends SlotLike> {
  /** The month or the week in view. `null` until it is known what day it is. */
  page: AppointmentSpan | null;
  /** The month of its first day. */
  month: PlainMonth | null;
  /** The day whose times are to be shown. */
  day: PlainDate | null;
  /** Of the open day, else of all days in view. */
  state: Known;
  /** Of a day, whatever is open. */
  stateOn: (date: PlainDate) => Known;
  /** How many times are free on a day, or `null` while nobody knows. */
  countOn: (date: PlainDate) => number | null;
  /** The times of the open day that haven't begun, taken ones too. */
  slots: readonly ReadSlot<Slot | SlotLike>[];
  /** The first day that can be booked. */
  first: PlainDate | null;
  /** The open day, when nothing is free before it and it isn't in the first month or week. */
  opening: PlainDate | null;
  /** The days without a single free time, when none is open. */
  empty: AppointmentSpan | null;
  open: (date: PlainDate) => void;
  /** Brings the month or the week of a day into view, and opens its first free day. */
  turn: (date: PlainDate) => void;
  /** Goes on to the next free day. Not there when there is none, or none can be booked. */
  lookOn: (() => void) | undefined;
  retry: () => void;
  refresh: () => void;
}

/** How many months it looks through for a free day before it asks whether to go on. */
const LOOKS = 3;

interface View {
  /** A day of what is in view. */
  anchor: PlainDate;
  day: PlainDate | null;
  /** What a search has gone through and found nothing in. */
  empty?: AppointmentSpan | undefined;
  opening?: PlainDate | undefined;
}

interface Search {
  after: PlainDate;
  /** A day of the month that is looked at now. */
  at: PlainDate;
  /** How many months are left, with this one. */
  left: number;
  /** Nobody has asked for it: it opens the picker. */
  isFirst: boolean;
}

const gregorian = { monthOf, daysOfMonth };
const isIn = (date: PlainDate, { start, end }: AppointmentSpan) => date >= start && date <= end;
const later = (a: PlainDate, b: PlainDate | null) => (b && b > a ? b : a);

/**
 * What a picker for appointments shows: which days are in view, which of them is open, and the way to
 * the first free one, which may be months ahead.
 */
export function useAppointmentView<Slot extends SlotLike = SlotLike>({
  now,
  today,
  chosenDay,
  unit,
  weekStartsOn,
  system = gregorian as DateCalendarSystem,
  min,
  max,
  ...source
}: UseAppointmentViewOptions<Slot>): AppointmentView<Slot> {
  const { timeZone } = source;
  const [view, setView] = useState<View | null>(() =>
    chosenDay ? { anchor: chosenDay, day: chosenDay } : null,
  );
  const [search, setSearch] = useState<Search | null>(null);
  const [seen, setSeen] = useState({ chosenDay, timeZone });

  const monthWith = (date: PlainDate): AppointmentMonth => {
    const month = system.monthOf(date);
    const days = system.daysOfMonth(month);
    return { month, first: days[0] as PlainDate, last: days.at(-1) as PlainDate };
  };
  const pageWith = (date: PlainDate): AppointmentSpan => {
    if (unit === "week") {
      const start = startOfWeek(date, weekStartsOn);
      return { start, end: addDays(start, 6) };
    }
    const { first, last } = monthWith(date);
    return { start: first, end: last };
  };
  const page = view && pageWith(view.anchor);
  const first = min && (!today || min > today) ? min : today;

  // A week may lie in two months.
  const ends = search ? [search.at] : page ? [page.start, page.end] : [];
  const wanted = ends.map(monthWith);
  const data = useAppointmentSlots<Slot>({
    ...source,
    wanted: wanted.filter(({ month }, i) => i === 0 || month !== wanted[0]?.month),
  });

  const stateOn = (date: PlainDate) => data.stateOf(system.monthOf(date));
  const slotsOn = (date: PlainDate) =>
    data.slotsOn(system.monthOf(date), date).filter(({ at }) => now === null || at > now);
  const freeOn = (date: PlainDate) =>
    first && clampDate(date, first, max) === date
      ? slotsOn(date).filter(({ isFree }) => isFree).length
      : 0;
  const firstFree = ({ start, end }: AppointmentSpan) => {
    for (let day = later(start, first); day <= end; day = addDays(day, 1)) {
      if (freeOn(day) > 0) return day;
    }
    return null;
  };
  /** The same among all that were given, however far away it is. */
  const firstGiven = (after: PlainDate) =>
    [...(data.given?.keys() ?? [])].sort().find((day) => day >= after && freeOn(day) > 0) ?? null;
  const canLookOn = (after: PlainDate) =>
    data.given ? firstGiven(after) !== null : !(max && after > max);

  // What follows is worked out while rendering, so that no day is painted that isn't the right one.
  if (seen.chosenDay !== chosenDay || seen.timeZone !== timeZone) {
    setSeen({ chosenDay, timeZone });
    if (chosenDay && chosenDay !== view?.day) {
      setView({ anchor: chosenDay, day: chosenDay });
      setSearch(null);
    } else if (!chosenDay && view?.day && stateOn(view.day) === "ready" && !freeOn(view.day)) {
      // In another zone its times are on the day before or after.
      setView({ anchor: view.anchor, day: null });
    }
  } else if (!view && first) {
    const begin = clampDate(first, null, max);
    setView({ anchor: begin, day: null });
    setSearch({ after: begin, at: begin, left: LOOKS, isFirst: true });
  } else if (view && search && stateOn(search.at) === "ready") {
    const { first: start, last } = monthWith(search.at);
    const end = max && max < last ? max : last;
    const found = data.given
      ? firstGiven(search.after)
      : firstFree({ start: later(start, search.after), end });
    const next = addDays(last, 1);
    if (found) {
      const isBeyond = search.isFirst && page && !isIn(found, page);
      setView({ anchor: found, day: found, ...(isBeyond && { opening: found }) });
      setSearch(null);
    } else if (!data.given && search.left > 1 && canLookOn(next)) {
      setSearch({ ...search, at: next, left: search.left - 1 });
    } else {
      // Of a list one knows all of it, so what is in view says enough.
      const empty = { start: search.after, end };
      setView({ anchor: view.anchor, day: null, ...(!data.given && { empty }) });
      setSearch(null);
    }
  } else if (page && view && !view.day && !search && ends.every((d) => stateOn(d) === "ready")) {
    const found = firstFree(page);
    if (found) setView({ anchor: view.anchor, day: found });
  }

  const day = view?.day ?? null;
  const states = (day && !search ? [day] : ends).map(stateOn);
  let state: Known = "ready";
  if (states.includes("error")) state = "error";
  else if (search || !view || states.includes("loading")) state = "loading";

  const after = addDays(view?.empty?.end ?? day ?? page?.end ?? "2026-12-31", 1);
  return {
    page,
    month: page && system.monthOf(page.start),
    day,
    state,
    stateOn,
    countOn: (date) => (stateOn(date) === "ready" ? freeOn(date) : null),
    slots: day ? slotsOn(day) : [],
    first,
    opening: (day && view?.opening) ?? null,
    empty: day ? null : (view?.empty ?? page),
    open: (date) => {
      setSearch(null);
      setView({ anchor: date, day: date });
    },
    turn: (date) => {
      // A row of days also tells of the week that it went to for the open day.
      if (view?.day && isIn(view.day, pageWith(date))) {
        setView({ ...view, anchor: date });
        return;
      }
      data.turn();
      setSearch(null);
      setView({ anchor: date, day: null });
    },
    lookOn:
      view && canLookOn(after)
        ? () => {
            data.turn();
            setSearch({ after, at: after, left: LOOKS, isFirst: false });
          }
        : undefined,
    retry: data.retry,
    refresh: data.refresh,
  };
}
