import { addDays, isPlainDate } from "./date-utils.js";
import type { IcsEvent } from "./ics.js";
import { formatRecurrence } from "./recurrence.js";
import { epochOf, toInstant, toWallTime } from "./time-zone.js";

/** An event to put into somebody's own calendar. Without an end it takes one hour, or one day. */
export type CalendarLinkEvent<Data = unknown> = Omit<IcsEvent<Data>, "end"> & {
  end?: string | undefined;
};

/** A calendar on the web that takes an event from an address. */
export interface CalendarLink {
  /** What people read: the name of the calendar. */
  label: string;
  /** The address that opens the event there, or `null` when that calendar can't take it. */
  getHref: (event: CalendarLinkEvent) => string | null;
}

const HOUR = 3_600_000;
/** Longer addresses fail without a word in some browsers, mail apps and servers. */
const LONGEST = 1800;

/**
 * The event with its end, and with moments in place of the times on a clock when it has a zone. A time
 * that can't be read throws.
 */
export function wholeEvent(event: CalendarLinkEvent): IcsEvent {
  const { start, end, timeZone } = event;
  if (start.length === 10) {
    // Whole days, which are the same days everywhere.
    const last = end && end > start ? end : start;
    if (isPlainDate(start) && isPlainDate(last)) return { ...event, end: last };
    throw new RangeError(
      `${JSON.stringify(start)} and ${JSON.stringify(last)} aren't two days such as "2026-12-24"`,
    );
  }
  const isWall = /T[\d:]+$/.test(start);
  const read = (time: string) =>
    epochOf(isWall ? (timeZone ? toInstant(time, timeZone) : `${time}Z`) : time);
  const from = read(start);
  const to = end === undefined ? from + HOUR : Math.max(from, read(end));
  // Without a zone it stays what it was: the same time on every clock.
  const write = (ms: number) =>
    new Date(ms).toISOString().replace(isWall && !timeZone ? /\..*$/ : /\.\d+/, "");
  return { ...event, start: write(from), end: write(to) };
}

/** `null` for an address that a page can't have, or one that would fill the link by itself. */
function pageOf(url: string | undefined): string | null {
  try {
    const { protocol, href } = new URL(url ?? "");
    return /^https?:$/.test(protocol) && href.length < LONGEST / 2 ? href : null;
  } catch {
    return null;
  }
}

/** Half of a pair, which no address can hold. */
const broken = /\p{Cs}/gu;

interface Texts {
  title: string;
  location: string;
  description: string;
}

/**
 * Writes an address, and shortens the texts until it isn't too long: first the description, then the
 * place and the title. The page of the event stays, below the description.
 */
function hrefOf(
  base: string,
  event: CalendarLinkEvent,
  params: (texts: { title: string; location: string; details: string }) => Record<string, string>,
): string {
  const page = pageOf(event.url);
  const texts: Texts = {
    title: event.title.replace(broken, ""),
    location: event.location?.replace(broken, "") ?? "",
    description: event.description?.replace(broken, "") ?? "",
  };
  const write = (change?: Partial<Texts>) => {
    const { title, location, description } = { ...texts, ...change };
    const details = [description, page].filter(Boolean).join("\n\n");
    const query = Object.entries(params({ title, location, details }))
      // Not URLSearchParams: some of these calendars show its "+" where a space was.
      .flatMap(([name, value]) => (value ? [`${name}=${encodeURIComponent(value)}`] : []));
    return `${base}?${query.join("&")}`;
  };
  for (const name of ["description", "location", "title"] as const) {
    if (write().length <= LONGEST) break;
    const signs = [...texts[name]];
    const cut = (count: number) =>
      count > 0 ? `${signs.slice(0, count).join("").trimEnd()}…` : "";
    let [fits, over] = [0, signs.length];
    while (over - fits > 1) {
      const middle = Math.floor((fits + over) / 2);
      if (write({ [name]: cut(middle) }).length <= LONGEST) fits = middle;
      else over = middle;
    }
    texts[name] = cut(fits);
  }
  return write();
}

const compact = (time: string) => time.replace(/[-:]/g, "");
/** These calendars read the description as HTML. It is a text, whatever is in it. */
const plain = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** The rule for a series that goes by the clock of a zone. */
const ruleOf = ({ recurrence: rule, start, timeZone }: IcsEvent) =>
  typeof rule === "string"
    ? rule.trim().replace(/^RRULE:/i, "")
    : rule && formatRecurrence(rule, start.length === 10 ? {} : { timeZone });

function google(event: CalendarLinkEvent): string | null {
  // It has no place for the days that are left out, and would show the event on them.
  if (event.recurrence && event.except?.length) return null;
  const whole = wholeEvent(event);
  const { start, end, timeZone } = whole;
  const rule = ruleOf(whole);
  // A series goes by the clocks of its zone, and one date by its moment.
  const isOnClock = rule !== undefined && timeZone !== undefined && start.endsWith("Z");
  const write = (time: string) =>
    compact(isOnClock ? toWallTime(time, timeZone, { seconds: true }) : time);
  // The end of whole days doesn't belong to the event there.
  const dates = [start, start.length === 10 ? addDays(end, 1) : end].map(write).join("/");
  return hrefOf(
    "https://calendar.google.com/calendar/render",
    event,
    ({ title, location, details }) => ({
      ...{ action: "TEMPLATE", text: title, dates, location, details: plain(details) },
      ...(isOnClock && { ctz: timeZone }),
      ...(rule && { recur: `RRULE:${rule}` }),
    }),
  );
}

const outlook =
  (host: string) =>
  (event: CalendarLinkEvent): string | null => {
    // It would put in the first date alone, and nobody would notice.
    if (event.recurrence) return null;
    const { start, end } = wholeEvent(event);
    const isDays = start.length === 10;
    return hrefOf(
      `https://${host}/calendar/0/deeplink/compose`,
      event,
      ({ title, location, details }) => ({
        ...{ path: "/calendar/action/compose", rru: "addevent", subject: title },
        ...{ startdt: start, enddt: isDays ? addDays(end, 1) : end, allday: isDays ? "true" : "" },
        ...{ location, body: plain(details).replace(/\n/g, "<br>") },
      }),
    );
  };

/**
 * Calendars on the web, each with its name and an address that opens an event there, filled in, for its
 * reader to save. Nothing is sent before somebody presses it. The names belong to their owners, who
 * don't promise that such an address works for ever.
 *
 * ```ts
 * calendarLinks.google.getHref({ id: "7", title: "Open day", start: "2026-12-24" })
 * ```
 */
export const calendarLinks = {
  google: { label: "Google Calendar", getHref: google },
  outlook: { label: "Outlook.com", getHref: outlook("outlook.live.com") },
  microsoft365: { label: "Microsoft 365", getHref: outlook("outlook.office.com") },
} satisfies Record<string, CalendarLink>;

/** The names of the calendars that are ready. */
export type CalendarLinkName = keyof typeof calendarLinks;

/** The moment at which an event is over, or `null` for one that repeats. */
export function eventEnd(event: CalendarLinkEvent): number | null {
  if (event.recurrence) return null;
  const { start, end, timeZone = "UTC" } = wholeEvent(event);
  return epochOf(
    start.length === 10
      ? toInstant(`${addDays(end, 1)}T00:00`, timeZone)
      : // Without a zone it is over in UTC when it is, for want of a better clock.
        start.endsWith("Z")
        ? end
        : `${end}Z`,
  );
}
