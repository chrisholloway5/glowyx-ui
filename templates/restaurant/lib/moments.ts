import { addDays, formatDate, type InstantLike, type PlainDate, toWallTime } from "glowyx-ui";
import { hours, money } from "@/content/house";
import { near } from "@/content/words";

const { locale } = money;

/** The day it is at the house at a moment. */
export const dayOf = (moment: InstantLike): PlainDate =>
  toWallTime(moment, hours.timeZone).slice(0, 10);

/** The clock on its wall, as "19:42". */
export const clockOf = (moment: InstantLike): string =>
  toWallTime(moment, hours.timeZone).slice(11, 16);

/** "Thursday 31 December". */
export const sayDay = (day: PlainDate): string =>
  formatDate(day, { locale, parts: { weekday: "long", day: "numeric", month: "long" } });

/** "today", "tomorrow", "Friday", for a day of the next seven. */
export function sayNear(moment: InstantLike, now: InstantLike): string {
  const day = dayOf(moment);
  const today = dayOf(now);
  if (day === today) return near.today;
  if (day === addDays(today, 1)) return near.tomorrow;
  return formatDate(day, { locale, parts: { weekday: "long" } });
}

/** "today at 19:05", "tomorrow at 12:00", "Friday at 17:30". */
export const sayMoment = (moment: InstantLike, now: InstantLike): string =>
  near.at(sayNear(moment, now), clockOf(moment));
