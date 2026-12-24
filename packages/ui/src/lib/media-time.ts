/**
 * Lengths of time and places in a film or a sound, in seconds as the browser counts them: as a clock,
 * in words and for the `dateTime` of a `time` element.
 * Kept free of "use client" so server components can call it.
 */

export interface ClockOptions {
  /**
   * Shows the hours also while there are none. Pass it when the total is an hour or more, so that the
   * time that runs beside it has as many places from the start. Default false.
   */
  hours?: boolean | undefined;
  /** Shows tenths of a second. Default false. */
  tenths?: boolean | undefined;
}

/** What a clock shows for a time that isn't known. */
const noTime = "-:--";

/**
 * A player that was sent to 0:10 can say 9.999999. This much is added before rounding down, in
 * seconds: enough for that, and too little to see.
 */
const slack = 0.001;

/** A time in its parts, rounded down. Undefined for NaN (no metadata yet), Infinity (live) and below 0. */
function partsOf(seconds: number) {
  const tenths = Math.floor((seconds + slack) * 10);
  if (!Number.isFinite(tenths) || tenths < 0) return undefined;
  const whole = Math.floor(tenths / 10);
  return {
    hour: Math.floor(whole / 3600),
    minute: Math.floor(whole / 60) % 60,
    second: whole % 60,
    tenth: tenths % 10,
  };
}

const twoPlaces = (value: number) => String(value).padStart(2, "0");

/**
 * "4:07", "1:04:07", with tenths "4:07.3". It rounds down, as a clock does, and has Latin digits in
 * every language. A time that isn't known gives "-:--": a film's duration is NaN before its metadata
 * is there, and Infinity when it is live.
 */
export function formatClock(seconds: number, options: ClockOptions = {}): string {
  const time = partsOf(seconds);
  if (!time) return noTime;
  const { hour, minute, second, tenth } = time;
  const start = options.hours || hour > 0 ? `${hour}:${twoPlaces(minute)}` : String(minute);
  return `${start}:${twoPlaces(second)}${options.tenths ? `.${tenth}` : ""}`;
}

/**
 * The same time in words, "4 minutes 7 seconds", for a screen reader: it reads the clock as "four
 * colon zero seven", or as a time of day. Empty for a time that isn't known. Without a locale it
 * follows the language of the browser, or of the server.
 */
export function spokenTime(seconds: number, locale?: Intl.LocalesArgument): string {
  const time = partsOf(seconds);
  if (!time) return "";
  const units = (["hour", "minute", "second"] as const).filter((unit) => time[unit] > 0);
  const words = (units.length > 0 ? units : (["second"] as const)).map((unit) =>
    new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "long" }).format(time[unit]),
  );
  return new Intl.ListFormat(locale, { type: "unit", style: "narrow" }).format(words);
}

/** "PT4M7S", for `<time dateTime>`. Undefined, which leaves the attribute out, for a time that isn't known. */
export function isoDuration(seconds: number): string | undefined {
  const time = partsOf(seconds);
  if (!time) return undefined;
  const { hour, minute, second } = time;
  const text = `${hour ? `${hour}H` : ""}${minute ? `${minute}M` : ""}${second ? `${second}S` : ""}`;
  return `PT${text || "0S"}`;
}

/** What stands before the first colon may be any number, "90:00"; each place after it has two digits. */
const clockPattern = /^\d+(:[0-5]\d){0,2}([.,]\d+)?$/;

/**
 * Reads a clock back into seconds: "4:07", "1:04:07", "4:07.3", and "90" as seconds. Undefined for
 * anything else, also for "4:75".
 */
export function parseClock(text: string): number | undefined {
  // NFKC turns the wide digits and colons that people type in Japanese or Chinese into plain ones.
  const clock = text.normalize("NFKC").trim();
  if (!clockPattern.test(clock)) return undefined;
  return clock
    .replace(",", ".")
    .split(":")
    .reduce((seconds, place) => seconds * 60 + Number(place), 0);
}
