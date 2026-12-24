import { afterEach, describe, expect, it, vi } from "vitest";
import {
  dayLabel,
  type FormatRelativeTimeOptions,
  formatRelativeTime,
  groupByDay,
  nextRelativeChange,
} from "./relative-format.js";

const BERLIN = "Europe/Berlin";
/** 14:00 in Berlin, a Thursday. */
const NOW = "2026-12-24T13:00:00Z";
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

const say = (value: string | number, options: Partial<FormatRelativeTimeOptions> = {}) =>
  formatRelativeTime(value, { now: NOW, locale: "en-US", timeZone: BERLIN, ...options });
const ago = (ms: number, options?: Partial<FormatRelativeTimeOptions>) =>
  say(Date.parse(NOW) - ms, options);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("runs on a server, where there is no window", () => {
  for (const name of ["window", "document", "navigator"]) vi.stubGlobal(name, undefined);
  expect(ago(3 * MINUTE)).toBe("3 minutes ago");
});

describe("formatRelativeTime", () => {
  it.each([
    [0, "now"],
    [44 * SECOND, "now"],
    [45 * SECOND, "1 minute ago"],
    [119 * SECOND, "1 minute ago"],
    [59 * MINUTE, "59 minutes ago"],
    [90 * MINUTE, "1 hour ago"],
    [13.5 * HOUR, "13 hours ago"],
    // Ahead of the reader's clock by a little, as a server's often is.
    [-59 * SECOND, "now"],
    [-60 * SECOND, "in 1 minute"],
    [-9.5 * HOUR, "in 9 hours"],
  ])("%s ms ago is %s", (ms, text) => {
    expect(ago(ms)).toBe(text);
  });

  it("says yesterday by the calendar in the zone and not by 24 hours", () => {
    const late = "2026-12-23T22:00:00Z"; // 23:00 in Berlin
    expect(say(late, { now: "2026-12-24T00:00:00Z" })).toBe("2 hours ago");
    expect(say(late, { now: "2026-12-24T11:59:00Z" })).toBe("yesterday");
    expect(say(late)).toBe("yesterday");
    // Still the same day in New York.
    expect(say(late, { timeZone: "America/New_York", now: "2026-12-24T04:00:00Z" })).toBe(
      "6 hours ago",
    );
    expect(say("2026-12-22T22:59:00Z")).toBe("2 days ago");
    expect(say("2026-12-25T10:00:00Z")).toBe("tomorrow");
  });

  it("never says less than a day for a plain date", () => {
    expect(say("2026-12-24")).toBe("today");
    expect(say("2026-12-24", { numeric: "always" })).toBe("today");
    expect(say("2026-12-23", { now: "2026-12-23T23:01:00Z" })).toBe("yesterday");
    expect(say("2026-12-25")).toBe("tomorrow");
  });

  it.each([
    ["2026-12-18", "6 days ago"],
    ["2026-12-17", "1 week ago"],
    ["2026-11-25", "4 weeks ago"],
    ["2026-11-24", "1 month ago"],
    ["2025-12-25", "11 months ago"],
    ["2025-12-24", "1 year ago"],
    ["2024-12-25", "1 year ago"],
    ["2027-01-07", "in 2 weeks"],
    ["2027-01-24", "in 1 month"],
    ["2028-12-24", "in 2 years"],
  ])("counts by the calendar: %s is %s", (date, text) => {
    expect(say(date)).toBe(text);
  });

  it("counts a month to the last day of a shorter one", () => {
    const now = "2027-02-28T12:00:00Z";
    expect(say("2027-01-31", { now })).toBe("1 month ago");
    // One full month, and not "last month", which is January.
    expect(say("2026-12-30", { now: "2027-02-27T12:00:00Z" })).toBe("1 month ago");
  });

  it("becomes the date from the threshold on, in both directions", () => {
    expect(say("2026-12-18", { threshold: 7 })).toBe("6 days ago");
    expect(say("2026-12-17", { threshold: 7 })).toBe("Dec 17, 2026");
    expect(say("2026-12-31T12:00:00Z", { threshold: 7 })).toBe("Dec 31, 2026");
    // The day in the zone.
    expect(say("2026-01-01T23:30:00Z", { threshold: 7, dateStyle: "long" })).toBe(
      "January 2, 2026",
    );
    expect(ago(3 * HOUR, { threshold: 1 })).toBe("3 hours ago");
  });

  it("has shorter units, numbers for names, and the length alone", () => {
    expect(ago(3 * HOUR, { unitStyle: "short" })).toBe("3 hr. ago");
    expect(ago(3 * HOUR, { unitStyle: "narrow" })).toBe("3h ago");
    expect(say("2026-12-23", { numeric: "always" })).toBe("1 day ago");
    expect(say("2026-12-21", { elapsed: true })).toBe("3 days");
    expect(say("2026-12-21", { elapsed: true, unitStyle: "narrow" })).toBe("3d");
    // Not 3m, which is three minutes.
    expect(say("2026-09-20", { elapsed: true, unitStyle: "narrow" })).toBe("3 mths");
    expect(ago(0, { elapsed: true })).toBe("now");
  });

  it("speaks the reader's language, with a capital only when it stands alone", () => {
    expect(say("2026-12-23", { locale: "de" })).toBe("gestern");
    expect(say("2026-12-23", { locale: "de", standalone: true })).toBe("Gestern");
    expect(say("2026-12-22", { locale: "de" })).toBe("vorgestern");
    expect(ago(3 * HOUR, { locale: "fr" })).toBe("il y a 3 heures");
    expect(ago(5 * MINUTE, { locale: "pl" })).toBe("5 minut temu");
    expect(say("2026-12-23", { locale: "ka", standalone: true })).toBe("გუშინ");
  });

  it("throws for what is no time, and for one without a zone", () => {
    expect(() => say("soon")).toThrow(RangeError);
    expect(() => say("2026-12-24T14:00")).toThrow("with its zone");
  });
});

describe("nextRelativeChange", () => {
  it("gives the time until its text changes", () => {
    const wait = (value: string, now: string, threshold?: number) =>
      nextRelativeChange(value, now, { timeZone: BERLIN, threshold });
    expect(wait(NOW, NOW)).toBe(45 * SECOND);
    expect(wait(NOW, "2026-12-24T13:02:10Z")).toBe(50 * SECOND);
    expect(wait("2026-12-24T01:00:00Z", NOW)).toBe(HOUR);
    // 13 hours ago at 23:30, and yesterday at midnight.
    expect(wait("2026-12-24T09:15:00Z", "2026-12-24T22:30:00Z")).toBe(30 * MINUTE);
    expect(wait("2026-12-22", NOW)).toBe(10 * HOUR);
    expect(wait("2026-12-10", NOW, 7)).toBe(Number.POSITIVE_INFINITY);
    // Always the date, also on the day itself.
    expect(wait("2026-12-31", NOW, 0)).toBe(Number.POSITIVE_INFINITY);
  });

  it("wakes up neither too early nor too late", () => {
    const start = Date.parse(NOW);
    const values = [
      // A little before and after each border, in milliseconds from now.
      ...[0.5, 0.75, 1, 1.5, 59, 60, 90, 600, 721, 779, 781, 840, 1000, 1500, 2700].flatMap(
        (minutes) => [start - minutes * MINUTE, start + minutes * MINUTE],
      ),
      ...["12-24", "12-18", "12-17", "12-10", "11-30", "11-24", "11-01", "02-28"].map(
        (day) => `2026-${day}`,
      ),
      ...["2026-12-31", "2027-01-23", "2027-01-24", "2027-02-28", "2027-03-31", "2028-02-29"],
      ...["2024-02-29", "2025-12-24", "2027-02-28T22:30:00Z", "2026-11-30T23:30:00Z"],
    ];
    for (const value of values) {
      for (const threshold of [undefined, 1, 7, 45]) {
        const options = { timeZone: BERLIN, threshold };
        const wait = nextRelativeChange(value, start, options);
        const name = `${value} ${threshold} ${wait}`;
        const text = (now: number) => `${name}: ${say(value, { now, threshold })}`;
        if (wait === Number.POSITIVE_INFINITY) {
          expect(text(start + 400 * 24 * HOUR)).toBe(text(start));
          continue;
        }
        expect(text(start + wait - 1)).toBe(text(start));
        expect(text(start + Math.floor(wait / 2))).toBe(text(start));
        expect(text(start + wait)).not.toBe(text(start));
      }
    }
  });
});

describe("dayLabel", () => {
  const label = (date: string, options = {}) =>
    dayLabel(date, { today: "2026-12-24", locale: "en-GB", ...options });

  it.each([
    ["2026-12-24", "Today"],
    ["2026-12-23", "Yesterday"],
    ["2026-12-25", "Tomorrow"],
    ["2026-12-18", "Friday"],
    ["2026-12-30", "Wednesday"],
    ["2026-12-17", "17 December"],
  ])("%s is %s", (date, text) => {
    expect(label(date)).toBe(text);
  });

  it("adds the year only when it is another one", () => {
    expect(label("2025-12-31")).toBe("31 December 2025");
    expect(label("2027-01-02", { dateStyle: "medium" })).toBe("2 Jan 2027");
    expect(label("2026-03-01", { dateStyle: "full" })).toBe("Sunday 1 March");
    expect(label("2026-12-31", { today: "2027-01-01" })).toBe("Yesterday");
  });

  it("begins with a capital only when it stands alone", () => {
    expect(label("2026-12-23", { locale: "fr" })).toBe("Hier");
    expect(label("2026-12-23", { locale: "fr", standalone: false })).toBe("hier");
    expect(label("2026-12-20", { locale: "fr" })).toBe("Dimanche");
  });
});

describe("groupByDay", () => {
  const items = [
    { id: 1, at: "2026-12-24T18:00:00Z" },
    { id: 2, at: "2026-12-24T04:30:00Z" }, // 23:30 on the 23rd in New York
    { id: 3, at: "2026-12-24T17:00:00Z" },
    { id: 4, at: "2026-12-25" },
  ];
  const shape = (options: Parameters<typeof groupByDay>[2], list = items) =>
    groupByDay(list, ({ at }) => at, options).map(({ date, items }) => [
      date,
      ...items.map(({ id }) => id),
    ]);

  it("groups 23:30 in New York under the day it is there", () => {
    expect(shape({ timeZone: "America/New_York" })).toEqual([
      ["2026-12-24", 1, 3],
      ["2026-12-23", 2],
      ["2026-12-25", 4],
    ]);
    expect(shape({ timeZone: "UTC" })[0]).toEqual(["2026-12-24", 1, 2, 3]);
  });

  it("orders the days when asked, and never the items of one", () => {
    const timeZone = "America/New_York";
    const days = (order: "ascending" | "descending") =>
      shape({ timeZone, order }).map(([date]) => date);
    expect(days("ascending")).toEqual(["2026-12-23", "2026-12-24", "2026-12-25"]);
    expect(days("descending")).toEqual(["2026-12-25", "2026-12-24", "2026-12-23"]);
  });

  it("puts items without a time last, and says so once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const list = [{ id: 9, at: "" }, ...items, { id: 10, at: "" }];
    expect(shape({ timeZone: "UTC", order: "descending" }, list).at(-1)).toEqual([null, 9, 10]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(groupByDay([], () => null, { timeZone: "UTC" })).toEqual([]);
    expect(() => groupByDay([], () => null, { timeZone: "Mars/Base" })).toThrow("Mars/Base");
  });
});
