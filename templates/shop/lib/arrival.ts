import { addDays, type InstantLike, type PlainDate, toInstant, toWallTime } from "glowyx-ui";
import { closedDays, leavesUntil, timeZone } from "../content/shop";

/** The day it is in the shop at a moment. */
export const dayIn = (moment: InstantLike): PlainDate => toWallTime(moment, timeZone).slice(0, 10);

/** Whether a parcel leaves or arrives on a day: not on Saturdays, Sundays and holidays. */
export function isWorkingDay(day: PlainDate): boolean {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  return weekday !== 0 && weekday !== 6 && !closedDays.includes(day);
}

/** The working day that is so many after a day. With 0 it is that day, or the next working one. */
export function workingDay(from: PlainDate, count: number): PlainDate {
  let day = from;
  let left = count;
  while (left > 0 || !isWorkingDay(day)) {
    day = addDays(day, 1);
    if (isWorkingDay(day) && left > 0) left -= 1;
  }
  return day;
}

export interface Arrival {
  /** The day on which it leaves, if it is ordered now. */
  leaves: PlainDate;
  /** Until when one has to order for that. */
  orderBy: string;
  /** The first and the last day on which it may be at the door. */
  first: PlainDate;
  last: PlainDate;
}

/** When a parcel is there that is ordered at a moment. `days` are the working days that it is on its way. */
export function arrivalOf(days: readonly [from: number, to: number], now: InstantLike): Arrival {
  const today = dayIn(now);
  const isLate = toWallTime(now, timeZone).slice(11, 16) >= leavesUntil;
  const leaves = workingDay(isWorkingDay(today) && isLate ? addDays(today, 1) : today, 0);
  return {
    leaves,
    orderBy: toInstant(`${leaves}T${leavesUntil}`, timeZone),
    first: workingDay(leaves, days[0]),
    last: workingDay(leaves, days[1]),
  };
}
