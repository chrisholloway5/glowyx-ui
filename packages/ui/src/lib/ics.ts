import { addDays, clampDate, isPlainDate, type PlainDate, parseTime } from "./date-utils.js";
import type { CalendarEvent } from "./event-layout.js";
import { formatRecurrence, type RecurrenceRule } from "./recurrence.js";
import {
  epochOf,
  type InstantLike,
  nextClockChange,
  type TimeZoneId,
  timeZoneOffset,
  toInstant,
  toWallTime,
} from "./time-zone.js";

/** Somebody who invites, or is invited. An address that is none is left out. */
export interface IcsPerson {
  email: string;
  name?: string | undefined;
}

/** An event with what a calendar file can say beside its time. All texts are plain ones, not HTML. */
export interface IcsEvent<Data = unknown> extends CalendarEvent<Data> {
  description?: string | undefined;
  /** An address that a map finds, or the name of a room. */
  location?: string | undefined;
  /** Its page, whole: "https://studio.example/courses/7". Another address is left out. */
  url?: string | undefined;
  /** How it repeats: a rule, or the text of one from another calendar. Give the first date only. */
  recurrence?: RecurrenceRule | string | undefined;
  /** The days on which one that repeats is left out. */
  except?: readonly PlainDate[] | undefined;
  /** The zone of its times when they have none, and of the clock by which it repeats. Default: that of the file. */
  timeZone?: TimeZoneId | undefined;
  /** Whether it takes the reader's time, so that nobody plans over it. Default `true`; say `false` for a holiday. */
  busy?: boolean | undefined;
  organizer?: IcsPerson | undefined;
  /** Who is asked to come. An invitation by mail needs them. */
  attendees?: readonly IcsPerson[] | undefined;
  /** Reminds so many minutes before the start, which is midnight for an all-day event. */
  alarmMinutes?: number | undefined;
  /** 1 for the first change of an invitation that was sent, 2 for the next: without it the old one stays. */
  sequence?: number | undefined;
}

export interface IcsOptions {
  /**
   * Your own: "studio.example". With it no other calendar has an event of the same id, and a file that is
   * opened twice changes its events and doesn't double them. So it stays the same for ever.
   */
  domain: string;
  /** The name of the calendar, which people see who subscribe to it. */
  name?: string | undefined;
  /** The program that wrote the file: "-//Studio//Courses//EN". Default: made of the domain. */
  productId?: string | undefined;
  /**
   * What a file in a mail is for: "REQUEST" invites and "CANCEL" takes the invitation back. A file to
   * download and a feed need none.
   */
  method?: "PUBLISH" | "REQUEST" | "CANCEL" | undefined;
  /**
   * The zone of times that have none, and of the clock by which events repeat. Without it such times are
   * the same on every reader's clock, as they are in a calendar.
   */
  timeZone?: TimeZoneId | undefined;
  /** When the file is made. Default: now. */
  now?: InstantLike | undefined;
}

const MINUTE = 60_000;
const YEAR = 366 * 24 * 60 * MINUTE;

/** The signs that no line may hold: control characters and half pairs. */
const forbidden = /(?![\t\n])[\p{Cc}\p{Cs}]/gu;

/** A text as a value. A line break is written, so that nothing in it can begin a line of the file. */
const text = (value: string) =>
  value
    .replace(/\r\n|[\r\u2028\u2029]/g, "\n")
    .replace(forbidden, "")
    .replace(/[\\;,]/g, "\\$&")
    .replace(/\n/g, "\\n");

/** "2026-12-24T09:00:00.000Z" as "20261224T090000Z". */
const compact = (time: string) => time.replace(/[-:]|\.\d+/g, "");

/** Breaks a line after 75 bytes, and never within a character. */
function fold(line: string): string {
  let folded = "";
  let bytes = 0;
  for (const sign of line) {
    const code = sign.codePointAt(0) ?? 0;
    const size = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    if (bytes + size > 75) {
      folded += "\r\n ";
      bytes = 1;
    }
    folded += sign;
    bytes += size;
  }
  return folded;
}

// ---- Time zones. A file describes each it names: when its clocks change, and by how much.

/** Every change from one offset to another, by the clock that is changed. */
interface Changes {
  from: number;
  to: number;
  walls: string[];
}

const offsetText = (minutes: number) => {
  const all = Math.round(Math.abs(minutes));
  const [hours, rest] = [Math.floor(all / 60), all % 60].map((n) => String(n).padStart(2, "0"));
  return `${minutes < 0 ? "-" : "+"}${hours}${rest}`;
};

/** "On the last Sunday of March", when all of them are and no year is missing. */
function ruleOf(walls: readonly string[]): string | null {
  const [first = ""] = walls;
  const dateOf = (wall: string) => new Date(`${wall}Z`);
  const weekOf = (wall: string) => Math.ceil(dateOf(wall).getUTCDate() / 7);
  const isLast = (wall: string) => addDays(wall.slice(0, 10), 7).slice(5, 7) !== wall.slice(5, 7);
  const yearOf = (wall: string) => Number(wall.slice(0, 4));
  const weekday = dateOf(first).getUTCDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  const isRegular = walls.every(
    (wall, i) =>
      yearOf(wall) === yearOf(first) + i &&
      wall.slice(5, 7) === first.slice(5, 7) &&
      wall.slice(11) === first.slice(11) &&
      dateOf(wall).getUTCDay() === weekday,
  );
  const week = walls.every(isLast) ? -1 : (weekOf(first) as 1 | 2 | 3 | 4);
  if (!isRegular || (week > 0 && !walls.every((wall) => weekOf(wall) === week))) return null;
  const month = Number(first.slice(5, 7));
  return formatRecurrence({ frequency: "yearly", interval: 1, month, nth: { week, weekday } });
}

/** The zone from the year before its first event on. A change that follows no rule is listed for ten years. */
function zoneLines(zone: TimeZoneId, first: number, now: number): string[] {
  const begin = Date.UTC(new Date(first).getUTCFullYear() - 1, 0);
  const end = Math.max(first, now) + 10 * YEAR;
  const kinds = new Map<string, Changes>();
  const add = (at: number, from: number, to: number) => {
    const kind = kinds.get(`${from} ${to}`) ?? { from, to, walls: [] };
    kinds.set(`${from} ${to}`, kind);
    kind.walls.push(new Date(at + from * MINUTE).toISOString().slice(0, 19));
  };
  for (let at = begin; at < end; ) {
    const change = nextClockChange(at, zone);
    const next = change ? epochOf(change.at) : at + YEAR;
    // Otherwise nothing says what the clocks show when the first event is.
    if (at === begin && !(change && next <= first)) {
      const offset = timeZoneOffset(begin, zone);
      add(begin, offset, offset);
    }
    if (change) add(next, change.from, change.to);
    at = next;
  }
  const lastYear = new Date(end - YEAR).toISOString();
  const lines = [...kinds.values()].flatMap(({ from, to, walls }) => {
    // One that has come to an end doesn't come again by a rule.
    const rule = (walls.at(-1) ?? "") > lastYear ? ruleOf(walls) : null;
    const kind = to > from ? "DAYLIGHT" : "STANDARD";
    // The format has a list of dates too, but some apps read the first of it and no other.
    return (rule ? walls.slice(0, 1) : walls).flatMap((wall) => [
      `BEGIN:${kind}`,
      `DTSTART:${compact(wall)}`,
      ...(rule ? [`RRULE:${rule}`] : []),
      `TZOFFSETFROM:${offsetText(from)}`,
      `TZOFFSETTO:${offsetText(to)}`,
      `END:${kind}`,
    ]);
  });
  return ["BEGIN:VTIMEZONE", `TZID:${zone}`, ...lines, "END:VTIMEZONE"];
}

// ---- Events.

function formOf(time: string): "day" | "wall" | "moment" | null {
  const day = time.slice(0, 10);
  if (time.length === 10) return isPlainDate(day) ? "day" : null;
  const clock = /^T([\d:]+)$/.exec(time.slice(10))?.[1];
  if (clock) return isPlainDate(day) && parseTime(clock) ? "wall" : null;
  try {
    epochOf(time);
    return "moment";
  } catch {
    return null;
  }
}

/** A line for somebody, or none when that is no address. */
function personLines(name: string, person: IcsPerson | undefined, params = ""): string[] {
  if (!person || !/^[^\s@<>"\p{Cc}\p{Cs}]+@[^\s@<>"\p{Cc}\p{Cs}]+$/u.test(person.email)) return [];
  const called = person.name?.replace(/\s+/g, " ").replace(forbidden, "").replace(/"/g, "'");
  return [`${name}${called ? `;CN="${called}"` : ""}${params}:mailto:${encodeURI(person.email)}`];
}

/** The line for a page. Whoever opens the file presses it, so it leads to one and starts no script. */
function urlLines(url: string | undefined): string[] {
  try {
    const { protocol, href } = new URL(url ?? "");
    return /^https?:$/.test(protocol) ? [`URL:${href}`] : [];
  } catch {
    return [];
  }
}

function eventLines(
  event: IcsEvent,
  { domain, method, timeZone }: IcsOptions,
  stamp: string,
  /** Is told the zones that the file must describe, and from when on. */
  needZone: (zone: TimeZoneId, from: number) => void,
): string[] {
  const { id, title, start, end, recurrence, except = [], alarmMinutes, sequence } = event;
  const fail = (problem: string) => {
    throw new RangeError(`The event ${JSON.stringify(id)} can't be written: ${problem}`);
  };
  const zone = event.timeZone ?? timeZone;
  const form = formOf(start);
  if (!form || form !== formOf(end)) {
    fail(
      `${JSON.stringify(start)} and ${JSON.stringify(end)} aren't two days, two moments with a zone or two times without one`,
    );
  }
  const repeats = recurrence !== undefined;
  if (repeats && form === "moment" && !zone) {
    fail(`a moment that repeats needs the timeZone of its clock, such as "Europe/Berlin"`);
  }

  // In UTC it would be an hour off as soon as the clocks change.
  const onClock = repeats && form !== "day" ? zone : undefined;
  const momentOf = (time: string) =>
    new Date(epochOf(form === "wall" && zone ? toInstant(time, zone) : time)).toISOString();
  const write = (time: string) => {
    if (form === "day") return compact(time);
    if (onClock && form === "moment") return compact(toWallTime(time, onClock, { seconds: true }));
    return compact(
      form === "wall" && (onClock || !zone) ? `${time}:00`.slice(0, 19) : momentOf(time),
    );
  };
  if (onClock) needZone(onClock, epochOf(momentOf(start)));
  const params = form === "day" ? ";VALUE=DATE" : onClock ? `;TZID=${onClock}` : "";
  const first = write(start);

  const lines = [
    "BEGIN:VEVENT",
    `UID:${text(id.includes("@") ? id : `${id}@${domain}`)}`,
    `DTSTAMP:${stamp}`,
    `DTSTART${params}:${first}`,
  ];
  // The format's end doesn't belong to the event, and is never its start.
  if (form === "day") lines.push(`DTEND${params}:${write(addDays(clampDate(end, start), 1))}`);
  else if (write(end) > first) lines.push(`DTEND${params}:${write(end)}`);

  if (repeats) {
    let rule: string;
    if (typeof recurrence === "string") {
      rule = recurrence.trim().replace(/^RRULE:/i, "");
      if (!/^(?=.*FREQ=)[A-Z\d=;,+-]+$/i.test(rule)) fail(`${JSON.stringify(rule)} is no rule`);
    } else {
      rule = formatRecurrence(recurrence, form === "day" ? {} : { timeZone: zone });
      // Its end has the form of its start.
      if (form === "wall" && !zone) rule = rule.replace(/UNTIL=\d+/, "$&T235959");
    }
    lines.push(`RRULE:${rule}`);
    const wrong = except.find((day) => !isPlainDate(day));
    if (wrong !== undefined) fail(`${JSON.stringify(wrong)} in except is no day`);
    const left = except.map((day) => compact(day) + first.slice(8));
    if (left.length > 0) lines.push(`EXDATE${params}:${left.join()}`);
  }

  lines.push(`SUMMARY:${text(title)}`);
  if (event.description) lines.push(`DESCRIPTION:${text(event.description)}`);
  if (event.location) lines.push(`LOCATION:${text(event.location)}`);
  lines.push(...urlLines(event.url), ...personLines("ORGANIZER", event.organizer));
  for (const person of event.attendees ?? []) {
    const asked = ";ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE";
    lines.push(...personLines("ATTENDEE", person, asked));
  }
  if (event.busy === false) lines.push("TRANSP:TRANSPARENT");
  if (sequence) lines.push(`SEQUENCE:${Math.trunc(sequence)}`);
  if (method === "CANCEL") lines.push("STATUS:CANCELLED");
  if (alarmMinutes !== undefined && Number.isFinite(alarmMinutes)) {
    const minutes = Math.round(alarmMinutes);
    lines.push(
      ...["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${text(title)}`],
      ...[`TRIGGER:${minutes > 0 ? "-" : ""}PT${Math.abs(minutes)}M`, "END:VALARM"],
    );
  }
  lines.push("END:VEVENT");
  return lines;
}

/**
 * The text of an .ics file, which every calendar app opens: one event to download, or all of them as a
 * feed that people subscribe to. It runs in a browser and on a server.
 *
 * An event with a time is written as a moment, and one that repeats with the clock of its zone, so that
 * 9:00 stays 9:00 when the clocks change. A date that can't be read and an id given twice are errors.
 *
 * It only writes. To read files from elsewhere, take a library that does that on your server.
 *
 * ```ts
 * // A button in the browser:
 * downloadFile(icsBlob(toIcs([course], { domain: "studio.example" })), "course.ics");
 *
 * // app/courses.ics/route.ts in Next.js, for the address webcal://studio.example/courses.ics
 * export async function GET() {
 *   const text = toIcs(await getCourses(), {
 *     domain: "studio.example", name: "Courses", timeZone: "Europe/Berlin",
 *   });
 *   return new Response(text, { headers: { "Content-Type": "text/calendar; charset=utf-8" } });
 * }
 * ```
 */
export function toIcs(events: readonly IcsEvent[], options: IcsOptions): string {
  const { domain, name, productId = `-//${domain}//Calendar//EN`, method } = options;
  const now = epochOf(options.now ?? Date.now());
  const stamp = compact(new Date(now).toISOString());
  const zones = new Map<TimeZoneId, number>();
  const needZone = (zone: TimeZoneId, from: number) =>
    zones.set(zone, Math.min(from, zones.get(zone) ?? from));
  const seen = new Set<string>();
  const written = events.flatMap((event) => {
    if (seen.has(event.id)) {
      throw new RangeError(
        `Two events have the id ${JSON.stringify(event.id)}, and a calendar would show one of them`,
      );
    }
    seen.add(event.id);
    return eventLines(event, options, stamp, needZone);
  });
  // A calendar has to have something in it, and a zone shows nothing.
  if (events.length === 0) needZone("UTC", now);
  const lines = [
    ...["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:${text(productId)}`, "CALSCALE:GREGORIAN"],
    ...(method ? [`METHOD:${text(method)}`] : []),
    // The second is older, and what most apps read.
    ...(name ? [`NAME:${text(name)}`, `X-WR-CALNAME:${text(name)}`] : []),
    ...[...zones].flatMap(([zone, from]) => zoneLines(zone, from, now)),
    ...written,
    "END:VCALENDAR",
  ];
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

/** The file for `downloadFile`, or to attach to a mail. */
export const icsBlob = (text: string): Blob =>
  new Blob([text], { type: "text/calendar;charset=utf-8" });
