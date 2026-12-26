import {
  addDays,
  daysBetween,
  listOccurrences,
  type PlainDate,
  type PlainDateTime,
  type RecurrenceRule,
  toInstant,
  toWallTime,
  type Weekday,
} from "glowyx-ui";

/** What can be otherwise on a single date of an event that repeats. */
export interface EventChange {
  /** It stays in the list, says so, and isn't counted. */
  cancelled?: boolean;
  /** What is new, as a sentence: "Now in the Town Hall". The place and the times are given anew besides. */
  moved?: string;
  /** Nobody can have a place any more. */
  full?: boolean;
  /** How many places there still are, once it is worth saying. */
  left?: number;
  place?: string;
  /** Another start on that date: `"2027-03-17T20:00"`. */
  start?: PlainDateTime;
  end?: PlainDateTime;
  /** A word for this one time: "First night", "Last time". */
  note?: string;
}

export interface EventEntry extends EventChange {
  id: string;
  title: string;
  /** Its own page. Without one the title is no link. */
  href?: string;
  /** The `id` of one of the `kinds`. */
  kind: string;
  /** By the clock of the place, or a day alone for something that has no hours. Of one that repeats, the first time. */
  start: PlainDateTime | PlainDate;
  /** Its end, or its last day. */
  end?: PlainDateTime | PlainDate;
  place: string;
  /** On the net, so the times are said with their zone. */
  online?: boolean;
  /** In the currency's own unit: 12.5. 0 is free, and without it nothing is said. */
  price?: number;
  /** The lowest of several prices, in place of `price`. */
  priceFrom?: number;
  /** What to know about the price: "No ticket needed", "Pay at the door". */
  priceNote?: string;
  /** The ids of `access`: what somebody can count on. */
  access?: readonly string[];
  /** Where places are had. */
  book?: string;
  /** The first day on which they are. */
  onSale?: PlainDate;
  /** Where to be told when a place comes free, once it is full. */
  waitlist?: string;
  /** How it repeats. */
  rule?: RecurrenceRule;
  /** The days on which it doesn't take place. */
  except?: readonly PlainDate[];
  /** What is otherwise on one date, by the day on which it was to start. */
  dates?: Readonly<Record<PlainDate, EventChange>>;
}

/** An event on one date. */
export interface EventDate {
  key: string;
  event: EventEntry;
  start: PlainDateTime | PlainDate;
  end: PlainDateTime | PlainDate | undefined;
  /** The day it stands under. What starts at half past midnight belongs to the evening before. */
  day: PlainDate;
  /** The day whose evening it ends on. */
  lastDay: PlainDate;
  /** Moments, for what has begun and what is over. */
  from: number;
  to: number;
}

/** Until then a night belongs to the day before. */
const NIGHT_ENDS = "05:00";
/** How long something is thought to last whose end nobody has told. */
const UNTOLD = 3 * 60 * 60 * 1000;

const hasTime = (value: string) => value.includes("T");
const dayPart = (value: string): PlainDate => value.slice(0, 10);

/** The day whose evening it is. */
export const eveningOf = (value: PlainDateTime | PlainDate): PlainDate =>
  hasTime(value) && value.slice(11, 16) < NIGHT_ENDS ? addDays(dayPart(value), -1) : dayPart(value);

/** The day whose evening it ends on. At five sharp it is still the evening before. */
const lastEveningOf = (value: PlainDateTime | PlainDate): PlainDate =>
  hasTime(value) && value.slice(11, 16) <= NIGHT_ENDS
    ? addDays(dayPart(value), -1)
    : dayPart(value);

/** What a clock on the wall shows, as a number to reckon with. */
const wall = (value: PlainDateTime) => Date.parse(`${value}Z`);

/** The end of an event that begins at `begins`: as long after it as the first time, also at another hour. */
function endFrom({ start, end }: EventEntry, begins: string): string | undefined {
  if (!end) return undefined;
  if ([start, end, begins].every(hasTime)) {
    return new Date(wall(begins) + wall(end) - wall(start)).toISOString().slice(0, 16);
  }
  const later = daysBetween(dayPart(start), dayPart(end));
  return `${addDays(dayPart(begins), later)}${end.slice(10)}`;
}

function onDate(given: EventEntry, start: string, zone: string): EventDate {
  const change = given.dates?.[dayPart(start)];
  const event = { ...given, ...change };
  // The last place is gone, whether or not somebody has written that it is full.
  if (event.left !== undefined && event.left <= 0) event.full = true;
  const begins = change?.start ?? start;
  const end = change?.end ?? endFrom(given, begins);
  const moment = (value: string) =>
    Date.parse(toInstant(hasTime(value) ? value : `${value}T00:00`, zone));
  const from = moment(begins);
  const day = eveningOf(begins);
  let to = from + UNTOLD;
  if (end && hasTime(end)) to = moment(end);
  // A day alone is there to its last minute.
  else if (end || !hasTime(begins)) to = moment(addDays(end ?? begins, 1));
  // An end before the start is a slip, and nobody misses the event for it.
  if (to <= from) to = from + UNTOLD;
  return {
    key: `${event.id} ${start}`,
    event,
    start: begins,
    end,
    day,
    lastDay: end && lastEveningOf(end) > day ? lastEveningOf(end) : day,
    from,
    to,
  };
}

/**
 * Every date of every event between two days, in order of time. What began before and still goes on is there too, and so
 * is the night that the first day begins with.
 */
export function datesOf(
  events: readonly EventEntry[],
  { first, last, zone }: { first: PlainDate; last: PlainDate; zone: string },
): EventDate[] {
  return events
    .flatMap((event) => {
      if (!event.rule) return [onDate(event, event.start, zone)];
      const long = event.end ? daysBetween(dayPart(event.start), dayPart(event.end)) : 0;
      const { start, rule, except } = event;
      const series = { start, rule, ...(except && { except }) };
      const [from, until] = [addDays(first, -long - 1), addDays(last, 1)];
      const moved = Object.entries(event.dates ?? {})
        // One that is put off for a week belongs to the day on which it takes place.
        .filter(([day, change]) => change.start && (day < from || day > until))
        .flatMap(([day]) => [...listOccurrences(series, day, day)]);
      return [...listOccurrences(series, from, until), ...moved].map((each) =>
        onDate(event, each, zone),
      );
    })
    .filter(({ day, lastDay }) => lastDay >= addDays(first, -1) && day <= last)
    .sort((one, other) => one.from - other.from || one.to - other.to);
}

export interface EventDay {
  day: PlainDate;
  /** In full: what starts on this day, and on the first one what began before. */
  events: EventDate[];
  /** What began on a day above and goes on. A line is enough for it. */
  still: EventDate[];
}

/**
 * The days from `first` on that have something. What has begun goes to the end of its day, where somebody still finds
 * the way in, and what is over goes away. After midnight today begins with what is left of the night.
 */
export function daysOf(
  dates: readonly EventDate[],
  { first, last, today, now }: { first: PlainDate; last: PlainDate; today: PlainDate; now: number },
): EventDay[] {
  const days = new Map<PlainDate, EventDay>();
  const on = (day: PlainDate) => {
    const known = days.get(day) ?? { day, events: [], still: [] };
    days.set(day, known);
    return known;
  };
  for (const date of dates) {
    if (date.to <= now) continue;
    const shown = date.day < first ? first : date.day;
    if (shown > last || (date.lastDay < first && first !== today)) continue;
    on(shown).events.push(date);
    // One that is cancelled doesn't go on.
    if (date.event.cancelled) continue;
    for (let day = addDays(shown, 1); day <= date.lastDay && day <= last; day = addDays(day, 1)) {
      on(day).still.push(date);
    }
  }
  const begun = ({ from }: EventDate) => Number(from <= now);
  return [...days.values()]
    .map((each) => ({
      ...each,
      events: [...each.events].sort((one, other) => begun(one) - begun(other)),
    }))
    .sort((one, other) => (one.day < other.day ? -1 : 1));
}

/** What is over, the last first. */
export function pastDays(dates: readonly EventDate[], now: number): EventDay[] {
  const days = new Map<PlainDate, EventDate[]>();
  for (const date of [...dates].reverse()) {
    if (date.to > now || date.event.cancelled) continue;
    days.set(date.lastDay, [...(days.get(date.lastDay) ?? []), date]);
  }
  return [...days]
    .map(([day, events]) => ({ day, events, still: [] }))
    .sort((one, other) => (one.day < other.day ? 1 : -1));
}

/** All dates of each event together, the one that comes first on top. */
export function byEvent(dates: readonly EventDate[]): EventDate[][] {
  const events = new Map<string, EventDate[]>();
  for (const date of dates) {
    events.set(date.event.id, [...(events.get(date.event.id) ?? []), date]);
  }
  return [...events.values()];
}

/** The weekend that is now or comes next, from today on. */
export function weekendFrom(
  today: PlainDate,
  weekend: readonly Weekday[],
): { first: PlainDate; last: PlainDate } {
  const isFree = (day: PlainDate) =>
    weekend.includes(new Date(`${day}T00:00Z`).getUTCDay() as Weekday);
  let first = today;
  for (let at = 0; at < 7 && !isFree(first); at++) first = addDays(first, 1);
  let last = first;
  for (let at = 0; at < 6 && isFree(addDays(last, 1)); at++) last = addDays(last, 1);
  return { first, last };
}

export const todayIn = (zone: string, now: number): PlainDate => toWallTime(now, zone).slice(0, 10);

export interface EventChoice {
  kinds: readonly string[];
  place: string;
  free: boolean;
  access: readonly string[];
}

/** Each question narrows it down. Of several kinds one is enough, and of what somebody needs, all. */
export const fits = (event: EventEntry, { kinds, place, free, access }: EventChoice): boolean =>
  (kinds.length === 0 || kinds.includes(event.kind)) &&
  (!place || event.place === place) &&
  (!free || event.price === 0) &&
  access.every((each) => event.access?.includes(each));
