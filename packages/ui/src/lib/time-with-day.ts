const HOUR = 3_600_000;

export interface TimeWithDayOptions {
  /** The time now. Without it no day is written. */
  now: number | null;
  locale?: Intl.LocalesArgument | undefined;
  timeZone?: string | undefined;
}

/**
 * A time of day, with its day where the hour alone could be another day's: "22:00", more than twelve
 * hours away "Thu 22:00", and after six days "14 May, 22:00".
 */
export function timeWithDay(
  moment: string | number | Date,
  { now, locale, timeZone }: TimeWithDayOptions,
): string {
  const at = new Date(moment);
  const away = now === null ? 0 : Math.abs(at.getTime() - now) / HOUR;
  return new Intl.DateTimeFormat(locale, {
    ...(away > 144 ? { day: "numeric", month: "short" } : away > 12 && { weekday: "short" }),
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(at);
}
