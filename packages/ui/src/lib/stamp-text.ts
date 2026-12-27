import { formatDate } from "./date-format.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "./time-zone.js";

/** The moment in milliseconds, or `null` for what can't be read, which mustn't take the page down. */
export function stampOf(value: InstantLike | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  try {
    const ms = Number(epochOf(value));
    // Four digits of a year, as more can't be written.
    return ms > -62e12 && ms < 253e12 ? ms : null;
  } catch {
    return null;
  }
}

export interface StampTextOptions {
  locale?: Intl.LocalesArgument | undefined;
  timeZone: TimeZoneId;
  /** Default: the clock. */
  now?: InstantLike | undefined;
}

/** "3 May", and with its year when that is another one than now. */
export function dayText(
  at: number,
  { locale, timeZone, now }: StampTextOptions,
  month: "long" | "short" = "long",
): string {
  const wall = toWallTime(at, timeZone);
  const today = toWallTime(stampOf(now) ?? Date.now(), timeZone);
  return formatDate(wall, {
    locale,
    parts: {
      day: "numeric",
      month,
      ...(wall.slice(0, 4) !== today.slice(0, 4) && { year: "numeric" }),
    },
  });
}
