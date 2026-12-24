/** A day: "2026-12-24". */
export type PlainDate = string;
/** A time on a 24-hour clock: "14:30", or "14:30:05". */
export type PlainTime = string;
/** Both: "2026-12-24T14:30". */
export type PlainDateTime = string;
/** A month: "2026-12". */
export type PlainMonth = string;
/** An ISO week: "2026-W52". */
export type PlainWeek = string;

/** Both ends belong to it. `null` is an end that isn't chosen yet, or that is open. */
export interface DateRange {
  start: PlainDate | null;
  end: PlainDate | null;
}

/** Some days: a function that says yes to them, or a list of days and ranges. */
export type DateMatcher = ((date: PlainDate) => boolean) | readonly (PlainDate | DateRange)[];

/** A day of the week as Date counts them: 0 is Sunday, 6 is Saturday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

// Everything counts days since 1970 in UTC, which has no clocks to change. The reader's own zone,
// which `new Date("…")` and getDate() bring in, is what moves a day in most date code.
const DAY = 86_400_000;
const pad = (value: number, length = 2) => String(value).padStart(length, "0");
const mod = (value: number, by: number) => ((value % by) + by) % by;

/** Without its fraction. NaN, from a field left empty, would end up in the text of a date. */
function whole(value: number): number {
  if (Number.isNaN(value)) throw new RangeError("NaN is not a number of days, months or minutes");
  return Math.trunc(value);
}

/** Days since 1970. A month or a day that is too large runs over into the next, as in Date. */
function serial(year: number, month: number, day: number): number {
  // Not Date.UTC alone, which reads the years 0 to 99 as 1900 to 1999.
  return new Date(Date.UTC(2000, month - 1, day)).setUTCFullYear(year, month - 1, day) / DAY;
}

const FIRST = serial(1, 1, 1);
const LAST = serial(9999, 12, 31);

/** The text of a day, held inside the years 1 to 9999: the format has no room for others. */
function dayText(days: number): PlainDate {
  const date = new Date(Math.min(Math.max(days, FIRST), LAST) * DAY);
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

const daysInMonth = (year: number, month: number) =>
  serial(year, month + 1, 1) - serial(year, month, 1);

function readDate(value: unknown): [year: number, month: number, day: number] | null {
  const found = typeof value === "string" ? /^(\d{4})-(\d\d)-(\d\d)$/.exec(value) : null;
  if (!found) return null;
  const [year, month, day] = found.slice(1).map(Number) as [number, number, number];
  const real = year > 0 && month > 0 && month < 13 && day > 0 && day <= daysInMonth(year, month);
  return real ? [year, month, day] : null;
}

function partsOf(date: PlainDate): [year: number, month: number, day: number] {
  const parts = readDate(date);
  if (!parts) throw new RangeError(`${JSON.stringify(date)} is not a date such as "2026-12-24"`);
  return parts;
}

const serialOf = (date: PlainDate) => serial(...partsOf(date));
/** 1 January 1970 was a Thursday. */
const weekdayOf = (days: number) => mod(days + 4, 7) as Weekday;

/** Whether it is a real day written as "2026-12-24". "2026-02-30" isn't, nor is a text with a time. */
export function isPlainDate(value: unknown): value is PlainDate {
  return readDate(value) !== null;
}

/** The day `days` later, or earlier with a number below 0. */
export function addDays(date: PlainDate, days: number): PlainDate {
  return dayText(serialOf(date) + whole(days));
}

/**
 * The same day `months` later, or the last one of a shorter month. Takes a month as well, and then
 * gives a month. To go on by steps, count each from the day you started from: from 31 January one
 * month is 28 February and two are 31 March, but a month after 28 February is 28 March.
 */
export function addMonths(date: PlainDate | PlainMonth, months: number): string {
  const isMonth = date.length === 7;
  const [year, month, day] = partsOf(isMonth ? `${date}-01` : date);
  const total = Math.min(Math.max(year * 12 + month - 1 + whole(months), 12), 119_999);
  const toYear = Math.floor(total / 12);
  const toMonth = (total % 12) + 1;
  const text = `${pad(toYear, 4)}-${pad(toMonth)}`;
  return isMonth ? text : `${text}-${pad(Math.min(day, daysInMonth(toYear, toMonth)))}`;
}

/** The same day `years` later. 29 February becomes the 28th in a year without one. Takes a month as well. */
export function addYears(date: PlainDate | PlainMonth, years: number): string {
  return addMonths(date, whole(years) * 12);
}

/** How many days `to` is after `from`: 1 from today to tomorrow, below 0 when it is before. */
export function daysBetween(from: PlainDate, to: PlainDate): number {
  return serialOf(to) - serialOf(from);
}

/** -1, 0 or 1, for `sort`. Also for months, times and date-times, when both have the same form. */
export function compareDates(a: PlainDate, b: PlainDate): -1 | 0 | 1 {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** The nearest day from `min` to `max`. When `min` is after `max`, `min` counts. */
export function clampDate(
  date: PlainDate,
  min?: PlainDate | null | undefined,
  max?: PlainDate | null | undefined,
): PlainDate {
  if (min && date < min) return min;
  return max && date > max ? (min && min > max ? min : max) : date;
}

/** The first day of the week that `date` is in. */
export function startOfWeek(date: PlainDate, weekStartsOn: number): PlainDate {
  const days = serialOf(date);
  return dayText(days - mod(weekdayOf(days) - weekStartsOn, 7));
}

// From CLDR 48. Not from getWeekInfo(): older engines lack it, and a server and a browser of
// another age must draw the same week. Regions that aren't here start on Monday.
const sundayFirst =
  "AG AS BD BR BS BT BU BW BZ CA CO DM DO ET GT GU HK HN ID IL IN IS JM JP KE KH KR LA MH MM MO MT " +
  "MX MZ NI NP PA PE PH PK PR PT PY RH SA SG SV TH TT TW UM US VE VI WS YD YE ZA ZW";
const saturdayFirst = "AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY";
const fridayAndSaturdayOff = "BH DZ EG IL IQ JO KW LY OM QA SA SD SY YD YE";
const weekdayKeys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/** The locale as Intl reads it: the first one of a list, the environment's own without any. */
export function localeOf(locale: Intl.LocalesArgument): Intl.Locale {
  const first = Array.isArray(locale) ? locale[0] : locale;
  return new Intl.Locale(
    (first as string | Intl.Locale | undefined) ??
      new Intl.DateTimeFormat().resolvedOptions().locale,
  );
}

/** "US" for "en" too. A region asked for in the tag, as in "en-US-u-rg-gbzzzz", wins as it does in Intl. */
function regionOf(locale: Intl.Locale): string {
  const asked = /-rg-([a-z]{2})/.exec(locale.toString())?.[1];
  return asked?.toUpperCase() ?? locale.maximize().region ?? "";
}

/** The first day of the week where the locale is spoken: 0 (Sunday) to 6 (Saturday). */
export function weekStartOf(locale?: Intl.LocalesArgument): Weekday {
  const own = localeOf(locale);
  const asked = weekdayKeys.indexOf(/-fw-([a-z]{3})/.exec(own.toString())?.[1] ?? "");
  if (asked >= 0) return asked as Weekday;
  const region = regionOf(own);
  if (region === "MV") return 5;
  if (region && sundayFirst.includes(region)) return 0;
  return region && saturdayFirst.includes(region) ? 6 : 1;
}

/** The days off where the locale is spoken, in their order: `[6, 0]` for most, `[5, 6]` in Egypt. */
export function weekendOf(locale?: Intl.LocalesArgument): readonly Weekday[] {
  const region = regionOf(localeOf(locale));
  if (region === "AF") return [4, 5];
  if (region === "IR") return [5];
  if (region === "IN" || region === "UG") return [0];
  return region && fridayAndSaturdayOff.includes(region) ? [5, 6] : [6, 0];
}

export interface WeekOptions {
  /** The first day of a week, 0 (Sunday) to 6. Default 1, as in ISO weeks. */
  weekStartsOn?: number | undefined;
  /** How many days of the new year make a week its first: 1 in the US. Default 4, as in ISO weeks. */
  minimalDays?: number | undefined;
}

/**
 * The number of the week, and the year it belongs to, which isn't always the date's: 1 January 2027
 * is in week 53 of 2026. Take both when you write a week.
 */
export function weekOf(date: PlainDate, options: WeekOptions = {}): { year: number; week: number } {
  const { weekStartsOn = 1, minimalDays = 4 } = options;
  const days = serialOf(date);
  // The week belongs to the year of the day by which it has enough days in it: ISO's Thursday.
  const decides = days - mod(weekdayOf(days) - weekStartsOn, 7) + 7 - minimalDays;
  const year = new Date(decides * DAY).getUTCFullYear();
  return { year, week: Math.floor((decides - serial(year, 1, 1)) / 7) + 1 };
}

/**
 * The four to six weeks a calendar shows for a month, each of seven days. The first and the last
 * hold days of the months beside it.
 */
export function monthRows(month: PlainMonth, weekStartsOn: number): PlainDate[][] {
  const [year, number] = partsOf(`${month}-01`);
  const first = serial(year, number, 1);
  const before = mod(weekdayOf(first) - weekStartsOn, 7);
  const rows = Math.ceil((before + daysInMonth(year, number)) / 7);
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: 7 }, (_, column) => dayText(first - before + row * 7 + column)),
  );
}

/** The month a day or a date-time is in. */
export function monthOf(date: PlainDate | PlainDateTime): PlainMonth {
  partsOf(date.slice(0, 10));
  return date.slice(0, 7);
}

/** Every day of a month, in order. */
export function daysOfMonth(month: PlainMonth): PlainDate[] {
  const [year, number] = partsOf(`${month}-01`);
  return Array.from({ length: daysInMonth(year, number) }, (_, i) => `${month}-${pad(i + 1)}`);
}

/** The range with its earlier day first, however it was chosen. */
export function orderDateRange(range: DateRange): DateRange {
  const { start, end } = range;
  return start && end && start > end ? { start: end, end: start } : range;
}

/** Whether a day is in a range. An end that is `null` is open; a range without any end holds nothing. */
export function isInDateRange(date: PlainDate, range: DateRange): boolean {
  const { start, end } = orderDateRange(range);
  return Boolean(start || end) && (!start || date >= start) && (!end || date <= end);
}

/** Whether a day is one of those the matcher means. Without a matcher none is. */
export function matchesDate(date: PlainDate, matcher: DateMatcher | null | undefined): boolean {
  if (typeof matcher === "function") return matcher(date);
  return (matcher ?? []).some((entry) =>
    typeof entry === "string" ? entry === date : isInDateRange(date, entry),
  );
}

/** The numbers of "14:30" or "14:30:05", or `null` when it is no time. "24:00" isn't: midnight is "00:00". */
export function parseTime(
  time: unknown,
): { hours: number; minutes: number; seconds: number } | null {
  const found =
    typeof time === "string" ? /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(time) : null;
  if (!found) return null;
  return { hours: Number(found[1]), minutes: Number(found[2]), seconds: Number(found[3] ?? 0) };
}

function timeOf(time: PlainTime) {
  const parts = parseTime(time);
  if (!parts) throw new RangeError(`${JSON.stringify(time)} is not a time such as "14:30"`);
  return parts;
}

/** The whole minutes since midnight. */
export function timeToMinutes(time: PlainTime): number {
  const { hours, minutes } = timeOf(time);
  return hours * 60 + minutes;
}

/** The time so many minutes after midnight. It goes round: 1440 is "00:00" and -30 is "23:30". */
export function minutesToTime(minutes: number): PlainTime {
  const total = mod(whole(minutes), 1440);
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/**
 * The time at the nearest step of so many minutes since midnight, or at the next or last one with
 * "up" and "down". A date-time goes on into the next day. A time alone has none, so it stays at the
 * day's last step rather than turn into the morning of the same day.
 */
export function roundTime(
  value: PlainTime | PlainDateTime,
  step: number,
  direction: "nearest" | "up" | "down" = "nearest",
): string {
  const at = value.indexOf("T");
  const day = at < 0 ? undefined : value.slice(0, at);
  const { hours, minutes, seconds } = timeOf(value.slice(at + 1));
  const by = Math.min(Math.max(Math.trunc(step) || 1, 1), 1440);
  const exact = hours * 60 + minutes + seconds / 60;
  const round = { nearest: Math.round, up: Math.ceil, down: Math.floor }[direction];
  const total = round(exact / by) * by;
  // The same day again when there is no next one: after 9999-12-31, or for a time alone.
  const next = day === undefined ? day : addDays(day, 1);
  // A step that doesn't divide the day would run past midnight: the next day begins its own steps.
  if (total >= 1440 && next !== day) return `${next}T00:00`;
  const time = minutesToTime(total < 1440 ? total : Math.floor(1439 / by) * by);
  return day === undefined ? time : `${day}T${time}`;
}
