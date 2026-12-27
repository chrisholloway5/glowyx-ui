import { isPlainDate, type PlainDate } from "./date-utils.js";
import { type TimeZoneId, toWallTime } from "./time-zone.js";

export interface AccessDays {
  locale: Intl.LocalesArgument;
  timeZone: TimeZoneId;
  /** The reader's day, or `null` while it isn't known. */
  today: PlainDate | null;
}

/**
 * The last day on which a right holds, in the words of the piece: "until 3 May 2027", or that it has
 * ended. A day that is written as one is the same day in every time zone; a moment is the reader's day.
 * The year is always there, for a right that ends in three years mustn't read as one that ends in May.
 * What is no day stays as it is.
 */
export function accessDay(
  until: string,
  { locale, timeZone, today }: AccessDays,
  words: { until: (day: string) => string; ended?: ((day: string) => string) | undefined },
): string {
  let day = until;
  if (!isPlainDate(until)) {
    try {
      day = toWallTime(until, timeZone).slice(0, 10);
    } catch {
      return words.until(until);
    }
  }
  const written = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(day));
  return today !== null && day < today
    ? (words.ended ?? words.until)(written)
    : words.until(written);
}
