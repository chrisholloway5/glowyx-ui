import { isPlainDate, type PlainDate } from "./date-utils.js";
import { dayBounds, epochOf, type InstantLike, type TimeZoneId, toWallTime } from "./time-zone.js";

/** A day such as `"2027-01-06"`, or a moment in it: a Date, milliseconds or a text with its zone. */
export type DeliveryDay = PlainDate | InstantLike;

const MINUTE = 60_000;
const DAY = 86_400_000;

const dayAt = (moment: InstantLike, zone: TimeZoneId): PlainDate =>
  toWallTime(moment, zone).slice(0, 10);

/** The first and the last day it arrives on, the same one twice for a single day. */
export function deliveryDays(
  arrives: DeliveryDay | readonly [from: DeliveryDay, to: DeliveryDay],
  zone: TimeZoneId,
): readonly [PlainDate, PlainDate] {
  const given = (Array.isArray(arrives) ? arrives : [arrives]) as readonly DeliveryDay[];
  const [first = "", last = first] = given
    .map((day) => (isPlainDate(day) ? day : dayAt(day, zone)))
    .sort();
  return [first, last];
}

/** How far each `now` was ahead of the visitor's clock when it came. */
const offsets = new Map<number, number>();
/** So many are kept: a page has one, or one for each answer of its server. */
const KEPT = 50;

/**
 * How far the server's clock is ahead of the visitor's. A `now` is true only in the moment it comes. When
 * the estimate is drawn a second time with the same one, as in a tab that is opened again, the time has
 * gone on, and would else begin again from there.
 */
export function clockOffset(now: number): number {
  const known = offsets.get(now);
  if (known !== undefined) return known;
  const offset = now - Date.now();
  const [oldest] = offsets.keys();
  if (oldest !== undefined && offsets.size >= KEPT) offsets.delete(oldest);
  offsets.set(now, offset);
  return offset;
}

export interface DeliveryMoment {
  /** The day it is there. */
  today: PlainDate;
  /** The time to order by has passed, or the last day has: nothing may be claimed any more. */
  isOver: boolean;
  /** Full minutes left to order, and 1 in the last one. Null with a day or more to go, or without an end. */
  minutesLeft: number | null;
  /** In how many milliseconds one of these changes. */
  next: number;
}

export interface DeliveryMomentOptions {
  /** The time it is, in milliseconds since 1970. */
  at: number;
  /** Until when to order. */
  orderBy?: InstantLike | null | undefined;
  /** The last day it arrives on. */
  last?: PlainDate | undefined;
  zone: TimeZoneId;
}

/** What is true of a delivery at a moment, and until when. */
export function deliveryMoment({ at, orderBy, last, zone }: DeliveryMomentOptions): DeliveryMoment {
  const today = dayAt(at, zone);
  const midnight = Date.parse(dayBounds(today, zone).end) - at;
  const left = orderBy == null ? Number.POSITIVE_INFINITY : epochOf(orderBy) - at;
  if (left <= 0 || (last !== undefined && last < today)) {
    return { today, isOver: true, minutesLeft: null, next: midnight };
  }
  const isNear = left < DAY;
  // A millisecond into the next minute, as the number changes there and not at its end.
  const change = isNear ? (left % MINUTE) + 1 : left - DAY + 1;
  return {
    today,
    isOver: false,
    minutesLeft: isNear ? Math.max(1, Math.floor(left / MINUTE)) : null,
    next: Math.min(midnight, isNear ? Math.min(change, left) : change),
  };
}
