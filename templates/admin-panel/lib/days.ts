import { addDays, daysBetween } from "glowyx-ui";
import type { Day } from "./types";

const two = (value: number) => String(value).padStart(2, "0");

/** The day of a moment, on this device's calendar. */
export function dayOf(moment: number): Day {
  const date = new Date(moment);
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export const today = (): Day => dayOf(Date.now());

/** 0 for Sunday. Noon keeps clear of the hours that a summer time takes away. */
export const weekdayOf = (day: Day) => new Date(`${day}T12:00`).getDay();

const isFree = (day: Day) => [0, 6].includes(weekdayOf(day));

/** The day so many working days later. */
export function workingDaysAfter(day: Day, count: number): Day {
  let next = day;
  for (let left = count; left > 0; ) {
    next = addDays(next, 1);
    if (!isFree(next)) left--;
  }
  return next;
}

/** The Monday of a day's week. */
export const mondayOf = (day: Day): Day => addDays(day, -((weekdayOf(day) + 6) % 7));

/** The days between two, both with them. */
export const daysFrom = (start: Day, end: Day): Day[] =>
  Array.from({ length: daysBetween(start, end) + 1 }, (_, index) => addDays(start, index));
