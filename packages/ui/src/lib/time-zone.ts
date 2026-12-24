import {
  addDays,
  isPlainDate,
  type PlainDate,
  type PlainDateTime,
  parseTime,
} from "./date-utils.js";

/** The name of a time zone: "Europe/Berlin", or "UTC". */
export type TimeZoneId = string;

/** A moment: an ISO text with its zone ("2026-12-24T14:30:00Z"), milliseconds since 1970 or a Date. */
export type InstantLike = string | number | Date;

export interface ToInstantOptions {
  /**
   * Which moment is meant when the clocks change. In spring an hour is missing: "earlier" and
   * "later" move the time back or on by that hour. In autumn an hour comes twice: they take the
   * first or the second. "compatible" moves on in spring and takes the first in autumn, as calendars
   * do. "reject" throws a RangeError for both. Default "compatible".
   */
  pick?: "compatible" | "earlier" | "later" | "reject" | undefined;
}

export interface ClockChange {
  /** The first moment with the new time, as an ISO text. */
  at: string;
  /** The offset before it, in minutes. */
  from: number;
  /** The offset from then on, in minutes. */
  to: number;
}

const MINUTE = 60_000;
const DAY = 86_400_000;

// Offsets are asked for inside these years only: a day outside them has another era in Intl's text.
const FIRST = Date.parse("0001-01-03T00:00:00Z");
const LAST = Date.parse("9999-12-29T00:00:00Z");

const clocks = new Map<string, Intl.DateTimeFormat>();

/** Writes a moment as numbers on a zone's clock. Kept by zone: making one is slow. */
function clockOf(zone: TimeZoneId): Intl.DateTimeFormat {
  const key = String(zone).toLowerCase();
  const kept = clocks.get(key);
  if (kept) return kept;
  let made: Intl.DateTimeFormat;
  try {
    // Without this, a zone left out would quietly be the zone of the server.
    if (!zone) throw new RangeError();
    made = new Intl.DateTimeFormat("en-US-u-ca-gregory-nu-latn", {
      timeZone: zone,
      // Not hour12: older engines write midnight as 24:00 with it.
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    throw new RangeError(
      `${JSON.stringify(zone)} is not a time zone that is known here, such as "Europe/Berlin"`,
    );
  }
  clocks.set(key, made);
  return made;
}

/** How far the zone's clock is ahead of UTC, in milliseconds. Before 1900 many had odd seconds. */
function offsetAt(ms: number, zone: TimeZoneId): number {
  const at = Math.min(Math.max(ms, FIRST), LAST);
  const [month, day, year = "", hour, minute, second] =
    clockOf(zone).format(at).match(/\d+/g) ?? [];
  const wall = Date.parse(`${year.padStart(4, "0")}-${month}-${day}T${hour}:${minute}:${second}Z`);
  return wall - Math.floor(at / 1000) * 1000;
}

const isoPattern = /^(\d{4}-\d\d-\d\d)T\d\d:\d\d(:\d\d([.,]\d+)?)?(Z|[+-]\d\d:\d\d)$/i;

/**
 * A moment as milliseconds since 1970. A text without a zone throws: `new Date()` would read it in
 * the zone of whoever runs it, and a server and a reader would get two moments.
 */
export function epochOf(instant: InstantLike): number {
  const day = typeof instant === "string" ? isoPattern.exec(instant)?.[1] : undefined;
  let ms = Number.NaN;
  if (typeof instant !== "string") {
    // Number(null) is 0: an empty field of a database would be the start of 1970.
    if (instant !== null) ms = Number(instant);
  } else if (isPlainDate(day)) ms = Date.parse(instant.toUpperCase().replace(",", "."));
  if (!Number.isFinite(ms) || Math.abs(ms) > DAY * 1e8) {
    const text = typeof instant === "string" ? JSON.stringify(instant) : String(instant);
    throw new RangeError(
      `${text} is not a moment such as "2026-12-24T14:30:00Z", with its zone, or a number of milliseconds`,
    );
  }
  return ms;
}

/** The wall time as if the zone were UTC. */
function wallOf(wall: PlainDateTime): number {
  const [day, time, rest] = String(wall).split("T");
  if (!isPlainDate(day) || !parseTime(time) || rest !== undefined) {
    throw new RangeError(`${JSON.stringify(wall)} is not a wall time such as "2026-12-24T14:30"`);
  }
  return Date.parse(`${wall}Z`);
}

/** The moments at which the zone's clock shows a time: one, two in autumn, none in spring. */
function momentsOf(wall: number, zone: TimeZoneId) {
  // No zone is more than 14 hours from UTC, so these two are before and after a change near the time.
  const before = wall - offsetAt(wall - DAY, zone);
  const after = wall - offsetAt(wall + DAY, zone);
  const real = [...new Set([before, after])]
    .filter((ms) => ms + offsetAt(ms, zone) === wall)
    .sort((a, b) => a - b);
  return { before, after, real };
}

/** The first moment after `low` with the offset that holds at `high`. */
function changeBetween(low: number, high: number, zone: TimeZoneId): number {
  const to = offsetAt(high, zone);
  let [last, first] = [low, high];
  while (first - last > 1) {
    const middle = Math.floor((first + last) / 2);
    if (offsetAt(middle, zone) === to) first = middle;
    else last = middle;
  }
  return first;
}

/** The moment at which the clocks of a zone show a time, as an ISO text in UTC. */
export function toInstant(
  wallTime: PlainDateTime,
  zone: TimeZoneId,
  options: ToInstantOptions = {},
): string {
  const { pick = "compatible" } = options;
  const { before, after, real } = momentsOf(wallOf(wallTime), zone);
  if (pick === "reject" && real.length !== 1) {
    throw new RangeError(
      `${wallTime} ${real.length ? "comes twice" : "doesn't exist"} in ${zone}, where the clocks change`,
    );
  }
  // Where the hour is missing, the offset from before the change gives the later time.
  const [first = 0, last = first] = real.length ? real : [after, before].sort((a, b) => a - b);
  const later = pick === "later" || (pick === "compatible" && real.length === 0);
  return new Date(later ? last : first).toISOString();
}

/**
 * What the clocks of a zone show at a moment: "2026-10-25T02:30". Seconds are left out, so that all
 * wall times have one form and can be compared as texts, unless you ask for them.
 */
export function toWallTime(
  instant: InstantLike,
  zone: TimeZoneId,
  options: { seconds?: boolean | undefined } = {},
): PlainDateTime {
  const ms = epochOf(instant);
  const text = new Date(ms + offsetAt(ms, zone)).toISOString();
  if (!/^\d{4}-/.test(text) || text.startsWith("0000")) {
    throw new RangeError(`${new Date(ms).toISOString()} is outside the years 1 to 9999`);
  }
  return text.slice(0, options.seconds ? 19 : 16);
}

/**
 * How many minutes the zone's clock is ahead of UTC at a moment: 120 in Berlin in summer, -210 in St
 * John's in winter. Before 1900 it can have a fraction.
 */
export function timeZoneOffset(instant: InstantLike, zone: TimeZoneId): number {
  return offsetAt(epochOf(instant), zone) / MINUTE;
}

const nameStyles = {
  offset: "shortOffset",
  short: "short",
  long: "long",
  generic: "longGeneric",
} as const;

const names = new Map<string, Intl.DateTimeFormat>();

/**
 * The zone in words: "GMT+2" by "offset", "Central European Summer Time" by "long", "Central
 * European Time" by "generic", which is the same all year. "short" gives "CEST" or "EDT" only where
 * the language uses it, and the offset elsewhere.
 */
export function timeZoneLabel(
  instant: InstantLike,
  zone: TimeZoneId,
  locale?: Intl.LocalesArgument,
  style: "offset" | "short" | "long" | "generic" = "offset",
): string {
  const ms = epochOf(instant);
  const key = `${String(locale)} ${zone} ${style}`;
  let format = names.get(key);
  if (!format) {
    // Throws for an unknown zone, with its name.
    clockOf(zone);
    format = new Intl.DateTimeFormat(locale, { timeZone: zone, timeZoneName: nameStyles[style] });
    names.set(key, format);
  }
  return format.formatToParts(ms).find(({ type }) => type === "timeZoneName")?.value ?? zone;
}

/** The zone of whoever runs it: the reader's in a browser, the server's on a server. "UTC" when it isn't known. */
export function localTimeZone(): TimeZoneId {
  const zone = new Intl.DateTimeFormat().resolvedOptions().timeZone;
  // Some systems say undefined, and some "Etc/Unknown".
  return zone && zone !== "Etc/Unknown" ? zone : "UTC";
}

/** All zones known here, by name, with "UTC", which Intl leaves out. Engines differ in a few names. */
export function timeZones(): TimeZoneId[] {
  return [...new Set([...Intl.supportedValuesOf("timeZone"), "UTC"])].sort();
}

interface TemporalLike {
  Instant: {
    fromEpochMilliseconds(ms: number): {
      toZonedDateTimeISO(zone: string): { equals(other: unknown): boolean };
    };
  };
}

const utcNames = /^(Etc\/)?(UTC|UCT|GMT|Zulu|Universal|Greenwich)$/i;

/** Whether two names mean one zone, as "Asia/Calcutta" and "Asia/Kolkata" do. */
export function isSameTimeZone(a: TimeZoneId, b: TimeZoneId): boolean {
  const [first, second] = [a, b].map((zone) => {
    const { timeZone } = clockOf(zone).resolvedOptions();
    return utcNames.test(timeZone) ? "UTC" : timeZone;
  });
  if (first === second) return true;
  // Engines with Temporal keep the name they were given, and Temporal knows which names are one.
  const { Temporal } = globalThis as { Temporal?: TemporalLike };
  const epoch = Temporal?.Instant.fromEpochMilliseconds(0);
  return epoch?.toZonedDateTimeISO(a).equals(epoch.toZonedDateTimeISO(b)) ?? false;
}

/** The first moment of a day. Where midnight is skipped, the one the clocks jump to. */
function startOfDay(date: PlainDate, zone: TimeZoneId): number {
  const { before, after, real } = momentsOf(wallOf(`${date}T00:00`), zone);
  return real[0] ?? changeBetween(after, before, zone);
}

/**
 * The first moment of a day and the first of the next one, as ISO texts, for a query such as
 * `at >= start && at < end`. Between them lie 23, 24 or 25 hours, and none for a day that a zone
 * left out, as Samoa did with 30 December 2011.
 */
export function dayBounds(date: PlainDate, zone: TimeZoneId): { start: string; end: string } {
  const [start, end] = [date, addDays(date, 1)].map((day) => startOfDay(day, zone)) as [
    number,
    number,
  ];
  return { start: new Date(start).toISOString(), end: new Date(end).toISOString() };
}

/** The next time the clocks change after a moment, or `null` when they don't within a year. */
export function nextClockChange(instant: InstantLike, zone: TimeZoneId): ClockChange | null {
  const from = epochOf(instant);
  const offset = offsetAt(from, zone);
  // By weeks: the shortest time between two changes is Morocco's month of Ramadan.
  for (let week = 0; week < 53; week++) {
    const low = from + week * 7 * DAY;
    const high = Math.min(low + 7 * DAY, from + 366 * DAY);
    const next = offsetAt(high, zone);
    if (next !== offset) {
      const at = changeBetween(low, high, zone);
      return { at: new Date(at).toISOString(), from: offset / MINUTE, to: next / MINUTE };
    }
  }
  return null;
}
