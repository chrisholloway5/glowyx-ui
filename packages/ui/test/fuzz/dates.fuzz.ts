/** Days, weeks, time zones, repeats and schedules, and the dates that people type. */
import * as fc from "fast-check";
import { expect } from "vitest";
import { type CronSchedule, nextCronRuns } from "../../src/lib/cron.js";
import {
  dateFieldOrder,
  formatDate,
  formatTimeOfDay,
  parseTypedDate,
  parseTypedTime,
} from "../../src/lib/date-format.js";
import { readDateRange } from "../../src/lib/date-range-text.js";
import {
  addDays,
  addMonths,
  daysBetween,
  daysOfMonth,
  isPlainDate,
  monthRows,
  roundTime,
  startOfWeek,
  type Weekday,
  weekOf,
} from "../../src/lib/date-utils.js";
import {
  formatRecurrence,
  listOccurrences,
  parseRecurrence,
  type RecurrenceRule,
} from "../../src/lib/recurrence.js";
import {
  dayBounds,
  nextClockChange,
  timeZoneOffset,
  toInstant,
  toWallTime,
} from "../../src/lib/time-zone.js";
import { holds, reads } from "./fuzz.js";

const DAY = 86_400_000;
const pad = (value: number, length = 2) => String(value).padStart(length, "0");
const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const at = (date: string) => Date.parse(`${date}T00:00Z`);

const daysFrom = (from: string, to: string) =>
  fc.integer({ min: at(from) / DAY, max: at(to) / DAY }).map((days) => dayOf(days * DAY));
const anyDay = fc.oneof(daysFrom("2019-12-01", "2032-02-01"), daysFrom("0001-01-01", "9999-12-31"));
const day = daysFrom("1990-01-01", "2045-12-31");
const weekday = fc.integer({ min: 0, max: 6 }).map((value) => value as Weekday);

holds(
  "isPlainDate says yes to the days that Date knows",
  [fc.nat(9999), fc.nat(14), fc.nat(33)],
  (year, month, date) => {
    const text = `${pad(year, 4)}-${pad(month)}-${pad(date)}`;
    const ms = at(text);
    expect(isPlainDate(text)).toBe(year > 0 && !Number.isNaN(ms) && dayOf(ms) === text);
  },
);
holds(
  "addDays and daysBetween count as Date does",
  [anyDay, fc.integer({ min: -4e6, max: 4e6 })],
  (date, days) => {
    const ms = Math.min(Math.max(at(date) + days * DAY, at("0001-01-01")), at("9999-12-31"));
    expect(addDays(date, days)).toBe(dayOf(ms));
    expect(daysBetween(date, addDays(date, days))).toBe((ms - at(date)) / DAY);
  },
);
holds(
  "addMonths keeps the day, or takes the last one of a shorter month",
  [day, fc.integer({ min: -900, max: 900 })],
  (date, months) => {
    const [year = 0, month = 0, own = 0] = date.split("-").map(Number);
    const first = new Date(Date.UTC(year, month - 1 + months, 1));
    const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0));
    const wanted = Math.min(own, last.getUTCDate());
    expect(addMonths(date, months)).toBe(`${dayOf(first.getTime()).slice(0, 8)}${pad(wanted)}`);
    expect(addMonths(date.slice(0, 7), months)).toBe(dayOf(first.getTime()).slice(0, 7));
  },
);
holds("weekOf counts ISO weeks", [anyDay], (date) => {
  // The week of 4 January is the first one, and Monday is its first day.
  const { year, week } = weekOf(date);
  fc.pre(year > 0 && year < 10_000);
  const first = startOfWeek(`${pad(year, 4)}-01-04`, 1);
  expect(daysBetween(first, startOfWeek(date, 1))).toBe((week - 1) * 7);
  expect(week).toBeLessThanOrEqual(53);
  // The Thursday of a week says which year it belongs to.
  expect(Number(addDays(startOfWeek(date, 1), 3).slice(0, 4))).toBe(year);
});
holds(
  "weekOf goes on by one from week to week",
  [day, weekday, fc.integer({ min: 1, max: 7 })],
  (date, weekStartsOn, minimalDays) => {
    const options = { weekStartsOn, minimalDays };
    const own = weekOf(date, options);
    const first = startOfWeek(date, weekStartsOn);
    for (let i = 0; i < 7; i++) expect(weekOf(addDays(first, i), options)).toEqual(own);
    const next = weekOf(addDays(first, 7), options);
    if (next.year === own.year) expect(next.week).toBe(own.week + 1);
    else {
      expect(next).toEqual({ year: own.year + 1, week: 1 });
      expect(own.week).toBeGreaterThanOrEqual(52);
    }
  },
);
holds("monthRows holds a whole month in whole weeks", [day, weekday], (date, weekStartsOn) => {
  const month = date.slice(0, 7);
  const rows = monthRows(month, weekStartsOn);
  const days = rows.flat();
  for (const [i, each] of days.entries()) expect(each).toBe(addDays(days[0] ?? "", i));
  for (const row of rows) {
    expect(row).toHaveLength(7);
    expect(new Date(at(row[0] ?? "")).getUTCDay()).toBe(weekStartsOn);
    expect(row.some((each) => each.startsWith(month))).toBe(true);
  }
  expect(days.filter((each) => each.startsWith(month))).toEqual(daysOfMonth(month));
});
holds(
  "roundTime goes to the next step and never past it",
  [day, fc.nat(1439), fc.nat(59), fc.integer({ min: 1, max: 1440 })],
  (date, minutes, seconds, step) => {
    const value = `${date}T${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}:${pad(seconds)}`;
    const ms = (text: string) => Date.parse(`${text}Z`);
    const [down, up] = [roundTime(value, step, "down"), roundTime(value, step, "up")];
    expect(ms(down)).toBeLessThanOrEqual(ms(value));
    expect(ms(up)).toBeGreaterThanOrEqual(ms(value));
    expect(ms(up) - ms(down)).toBeLessThanOrEqual(step * 60_000);
    expect([down, up]).toContain(roundTime(value, step));
  },
);

const zone = fc.constantFrom(
  ...["UTC", "Europe/Berlin", "Europe/London", "Europe/Dublin", "America/New_York"],
  ...["America/St_Johns", "America/Sao_Paulo", "Africa/Casablanca", "Asia/Tehran", "Asia/Kolkata"],
  ...["Asia/Kathmandu", "Asia/Gaza", "Australia/Lord_Howe", "Pacific/Apia", "Pacific/Chatham"],
);
const moment = fc
  .integer({ min: at("1975-01-01") / 1000, max: at("2045-01-01") / 1000 })
  .map((all) => all * 1000);
/** Around the days on which clocks change, which one moment in a hundred would meet by chance. */
const change = fc
  .tuple(moment, zone, fc.integer({ min: -100, max: 100 }))
  .map(([ms, zone, minutes]): [number, string] => {
    const found = nextClockChange(ms, zone);
    return [found ? Date.parse(found.at) + minutes * 60_000 : ms, zone];
  });
const momentIn = fc.oneof(fc.tuple(moment, zone), change);

holds("toInstant finds the moment whose time toWallTime wrote", [momentIn], ([ms, zone]) => {
  const wall = toWallTime(ms, zone, { seconds: true });
  const own = new Date(ms).toISOString();
  const found = (["earlier", "later"] as const).map((pick) => toInstant(wall, zone, { pick }));
  expect(found).toContain(own);
  for (const each of found) expect(toWallTime(each, zone, { seconds: true })).toBe(wall);
  expect(toInstant(wall, zone)).toBe(found[0]);
});
holds("a time that the clocks skip is moved on by as much", [momentIn], ([ms, zone]) => {
  const change = nextClockChange(ms, zone);
  fc.pre(change !== null && change.to > change.from);
  if (!change) return;
  const missing = new Date(Date.parse(change.at) + change.from * 60_000).toISOString().slice(0, 16);
  const gap = (change.to - change.from) * 60_000;
  expect(Date.parse(toInstant(missing, zone))).toBe(Date.parse(change.at));
  expect(Date.parse(toInstant(missing, zone, { pick: "earlier" }))).toBe(
    Date.parse(change.at) - gap,
  );
  expect(() => toInstant(missing, zone, { pick: "reject" })).toThrow(RangeError);
});
holds(
  "nextClockChange finds the first change, to the second",
  [momentIn, fc.double({ min: 0, max: 1, noNaN: true })],
  ([ms, zone], share) => {
    const change = nextClockChange(ms, zone);
    const end = change ? Date.parse(change.at) : ms + 366 * DAY;
    if (change) {
      expect(end).toBeGreaterThan(ms);
      expect(timeZoneOffset(end - 1000, zone)).toBe(change.from);
      expect(timeZoneOffset(end, zone)).toBe(change.to);
    }
    // Nothing changes on the way there.
    const between = ms + Math.floor((share * (end - 1000 - ms)) / 1000) * 1000;
    if (end - 1000 > ms) expect(timeZoneOffset(between, zone)).toBe(timeZoneOffset(ms, zone));
  },
);
holds("dayBounds begins with the first moment of a day", [momentIn], ([ms, zone]) => {
  const wall = toWallTime(ms, zone);
  const date = wall.slice(0, 10);
  // St John's once put its clocks back at 0:01, over midnight, and then a day has two parts.
  fc.pre(toInstant(wall, zone, { pick: "earlier" }) === toInstant(wall, zone, { pick: "later" }));
  const { start, end } = dayBounds(date, zone);
  expect(ms).toBeGreaterThanOrEqual(Date.parse(start));
  expect(ms).toBeLessThan(Date.parse(end));
  expect(toWallTime(start, zone).slice(0, 10)).toBe(date);
  expect(toWallTime(Date.parse(start) - 1000, zone).slice(0, 10) < date).toBe(true);
  expect(toWallTime(end, zone).slice(0, 10) > date).toBe(true);
});

const some = (min: number, max: number) =>
  fc.uniqueArray(fc.integer({ min, max }), { minLength: 1, maxLength: 5 });
const often: fc.Arbitrary<CronSchedule> = fc.record({
  minute: fc.oneof(fc.constant(null), some(0, 59)),
  hour: fc.oneof(fc.constant(null), some(0, 23)),
  dayOfMonth: fc.oneof(fc.constant(null), some(1, 31)),
  month: fc.constantFrom(null, [1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12]),
  weekday: fc.oneof(fc.constant(null), some(0, 6)),
});
holds(
  "nextCronRuns finds what a clock that is looked at each minute finds",
  [often, fc.tuple(moment, zone)],
  (schedule, [from, timeZone]) => {
    const [first] = nextCronRuns(schedule, { from, timeZone, count: 1 });
    const end = Date.parse(first ?? "");
    expect(end).toBeGreaterThan(from);
    // A day on which the clocks change has rules of its own, and some weeks are enough.
    fc.pre(end - from < 40 * DAY);
    const offset = timeZoneOffset(from, timeZone);
    for (let at = from - DAY; at < end + 2 * DAY; at += DAY)
      fc.pre(timeZoneOffset(at, timeZone) === offset);
    const isOnDay = (wall: Date) => {
      if (!(schedule.month?.includes(wall.getUTCMonth() + 1) ?? true)) return false;
      const date = schedule.dayOfMonth?.includes(wall.getUTCDate());
      const weekday = schedule.weekday?.includes(wall.getUTCDay());
      // One of the two is enough when both are given.
      return date === undefined || weekday === undefined
        ? (date ?? weekday ?? true)
        : date || weekday;
    };
    const wall = new Date(from + offset * 60_000);
    wall.setUTCSeconds(60, 0);
    for (;;) {
      if (!isOnDay(wall)) wall.setUTCHours(24, 0);
      else if (!(schedule.hour?.includes(wall.getUTCHours()) ?? true)) wall.setUTCMinutes(60);
      else if (!(schedule.minute?.includes(wall.getUTCMinutes()) ?? true)) wall.setUTCSeconds(60);
      else break;
    }
    expect(first).toBe(new Date(wall.getTime() - offset * 60_000).toISOString());
  },
);

const nth = fc.record({
  week: fc.constantFrom(1 as const, 2 as const, 3 as const, 4 as const, -1 as const),
  weekday,
});
const monthDay = fc.oneof(fc.integer({ min: 1, max: 31 }), fc.constant(-1));
const month = fc.integer({ min: 1, max: 12 });
const own = fc.oneof(
  fc.record({ frequency: fc.constant("daily" as const) }),
  fc.record(
    {
      frequency: fc.constant("weekly" as const),
      weekdays: fc.uniqueArray(weekday, { minLength: 1 }),
    },
    { requiredKeys: ["frequency"] },
  ),
  fc.record(
    { frequency: fc.constant("monthly" as const), monthDay },
    { requiredKeys: ["frequency"] },
  ),
  fc.record({ frequency: fc.constant("monthly" as const), nth }),
  fc.record({ frequency: fc.constant("yearly" as const), month, monthDay }),
  fc.record({ frequency: fc.constant("yearly" as const), month, nth }),
  fc.record({ frequency: fc.constant("yearly" as const) }),
);
const rule: fc.Arbitrary<RecurrenceRule> = fc
  .tuple(
    own,
    fc.record(
      { interval: fc.integer({ min: 1, max: 5 }), weekStartsOn: weekday },
      { requiredKeys: ["interval"] },
    ),
    fc.oneof(
      fc.constant({}),
      fc.record({ count: fc.integer({ min: 1, max: 40 }) }),
      fc.record({ until: daysFrom("2024-01-01", "2030-12-31") }),
    ),
  )
  .map(([own, basis, end]) => ({ ...own, ...basis, ...end }));

const repeats = [
  ..."=;:,-+0123456789",
  ...["RRULE:", "FREQ=", "DAILY", "WEEKLY", "MONTHLY", "YEARLY", ";BYDAY=", "MO", "-1FR", "\n"],
  ...[";COUNT=", ";INTERVAL=", ";UNTIL=20261224T000000Z", ";BYMONTHDAY=", ";BYMONTH=", "\r\n "],
  ...[";BYSETPOS=", ";WKST=SU", " "],
];
reads("parseRecurrence", repeats, (text) => {
  const rule = parseRecurrence(text);
  // What it takes for a rule is one that it can write, and reads the same way again.
  if (!("unsupported" in rule)) expect(parseRecurrence(formatRecurrence(rule))).toEqual(rule);
});
holds(
  "parseRecurrence reads whatever formatRecurrence writes",
  [rule, fc.option(zone, { nil: undefined })],
  (rule, timeZone) => {
    expect(parseRecurrence(formatRecurrence(rule, { timeZone }), { timeZone })).toEqual(rule);
  },
);

/** Whether a rule means a day: looked up for this day alone, however many came before it. */
function isMeant(date: string, first: string, rule: RecurrenceRule): boolean {
  const [year = 0, month = 0, day = 0] = date.split("-").map(Number);
  const [firstYear = 0, firstMonth = 0, firstDay = 0] = first.split("-").map(Number);
  const weekday = new Date(at(date)).getUTCDay() as Weekday;
  const isTurn = (gone: number) => gone % rule.interval === 0;
  if (rule.frequency === "daily") return isTurn(daysBetween(first, date));
  if (rule.frequency === "weekly") {
    const [from, to] = [first, date].map((each) => startOfWeek(each, rule.weekStartsOn ?? 1));
    const days = rule.weekdays ?? [new Date(at(first)).getUTCDay()];
    return days.includes(weekday) && isTurn(daysBetween(from ?? "", to ?? "") / 7);
  }
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const wanted = rule.monthDay ?? firstDay;
  const isDay = rule.nth
    ? rule.nth.weekday === weekday &&
      (rule.nth.week === -1 ? day + 7 > last : Math.ceil(day / 7) === rule.nth.week)
    : day === (wanted === -1 ? last : wanted);
  if (rule.frequency === "monthly")
    return isDay && isTurn((year - firstYear) * 12 + month - firstMonth);
  return isDay && month === (rule.month ?? firstMonth) && isTurn(year - firstYear);
}
holds(
  "listOccurrences finds the days that a walk through the calendar finds",
  [rule, daysFrom("2024-01-01", "2026-12-31"), fc.nat(500), fc.nat(700)],
  (rule, start, skipped, length) => {
    const from = addDays(start, skipped);
    const to = addDays(from, length);
    const wanted: string[] = [];
    let count = 0;
    for (let date = start; date <= to; date = addDays(date, 1)) {
      if (date !== start && !isMeant(date, start, rule)) continue;
      count++;
      if (rule.count && count > rule.count) break;
      if (rule.until && date > rule.until && date !== start) break;
      if (date >= from) wanted.push(date);
    }
    expect([...listOccurrences({ start, rule }, from, to)]).toEqual(wanted);
  },
);
holds(
  "listOccurrences has nothing twice in two windows side by side, and leaves nothing out",
  [rule, momentIn, fc.nat(60 * 24 * 30), fc.nat(60 * 24 * 30)],
  (rule, [start, timeZone], one, two) => {
    const series = { start: new Date(start).toISOString(), rule, timeZone };
    const [middle, end] = [start + one * 60_000, start + (one + two) * 60_000];
    const list = (from: number, to: number) => [...listOccurrences(series, from, to)];
    const all = list(start, end);
    expect([...list(start, middle), ...list(middle, end)]).toEqual(all);
    for (const each of all) {
      expect(Date.parse(each)).toBeGreaterThanOrEqual(start);
      expect(Date.parse(each)).toBeLessThan(end);
    }
  },
);

const typedDates = [
  ..."0123456789./-:, T年月日",
  ...["am", "pm", "AM", "h", "min", "March", "märz", "Dec", "2026", "24", "٣", "Z", "th", "of "],
  ...["24.12.", "to", " – ", "bis"],
];
const today = "2026-12-26";
const locales = ["en", "en-GB", "de", "fr", "pl", "ar-EG", "ja", "ko", "hu", "pt-BR"];
const locale = fc.constantFrom(...locales);
reads("parseTypedDate", typedDates, (text) => {
  for (const locale of ["en", "de", "ar-EG", "ja"]) {
    const { value } = parseTypedDate(text, { locale, today });
    if (value !== undefined) expect(isPlainDate(value)).toBe(true);
  }
});
reads("parseTypedTime", typedDates, (text) => {
  for (const locale of ["en", "de", "ar-EG", "ja"]) {
    const { value } = parseTypedTime(text, { locale });
    if (value !== undefined) expect(value).toMatch(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/);
  }
});
const orders = new Map(["en", "de", "ja"].map((each) => [each, dateFieldOrder(each)]));
reads("readDateRange", typedDates, (text) => {
  for (const [locale, tokens] of orders) {
    const range = readDateRange(text, { tokens, locale, now: `${today}T12:00` });
    if (range) expect([range.start, range.end].every(isPlainDate)).toBe(true);
  }
});
holds(
  "parseTypedDate reads whatever formatDate writes",
  [day, locale, fc.constantFrom("full", "long", "medium", "short")],
  (date, locale, dateStyle) => {
    const text = formatDate(date, { locale, dateStyle });
    expect(parseTypedDate(text, { locale, today })).toEqual({ value: date });
  },
);
holds(
  "parseTypedTime reads whatever formatTimeOfDay writes",
  [fc.nat(86_399), locale, fc.constantFrom(undefined, 12, 24), fc.boolean()],
  (all, locale, hourCycle, seconds) => {
    const time = new Date(all * 1000).toISOString().slice(11, seconds ? 19 : 16);
    const text = formatTimeOfDay(time, { locale, hourCycle, seconds });
    expect(parseTypedTime(text, { locale, hourCycle }).value).toBe(time);
  },
);
