import { afterEach, describe, expect, it, vi } from "vitest";
import {
  bucketsFor,
  type DatePresetOption,
  dateRangePresets,
  periodOf,
  periodRange,
  previousPeriod,
  resolveDatePreset,
  resolvePeriod,
  shiftPeriod,
} from "./date-periods.js";

const TODAY = "2026-12-24";
const range = (start: string, end: string) => ({ start, end });

afterEach(() => {
  vi.unstubAllGlobals();
});

it("runs on a server, where there is no window", () => {
  for (const name of ["window", "document", "navigator"]) vi.stubGlobal(name, undefined);
  expect(resolveDatePreset("today", TODAY)).toEqual(range(TODAY, TODAY));
});

describe("periodRange, periodOf and shiftPeriod", () => {
  it.each([
    ["2026-12-24", "2026-12-24", "2026-12-24"],
    ["2026-W52", "2026-12-21", "2026-12-27"],
    ["2026-W01", "2025-12-29", "2026-01-04"],
    ["2026-W53", "2026-12-28", "2027-01-03"],
    ["2028-02", "2028-02-01", "2028-02-29"],
    ["2026-Q4", "2026-10-01", "2026-12-31"],
    ["2026", "2026-01-01", "2026-12-31"],
    ["9999-12", "9999-12-01", "9999-12-31"],
    ["9999", "9999-01-01", "9999-12-31"],
  ])("%s lasts from %s to %s", (value, start, end) => {
    expect(periodRange(value)).toEqual(range(start, end));
  });

  it("starts quarters and years at the fiscal year's month", () => {
    const april = { fiscalYearStart: 4 };
    expect(periodRange("2026-Q1", april)).toEqual(range("2026-04-01", "2026-06-30"));
    expect(periodRange("2026-Q4", april)).toEqual(range("2027-01-01", "2027-03-31"));
    expect(periodRange("2026", april)).toEqual(range("2026-04-01", "2027-03-31"));
    expect(periodOf("2027-03-31", "quarter", april)).toBe("2026-Q4");
    expect(periodOf("2027-03-31", "year", april)).toBe("2026");
    expect(resolveDatePreset("this-quarter", "2027-02-10", april)).toEqual(
      range("2027-01-01", "2027-03-31"),
    );
    expect(() => periodOf(TODAY, "year", { fiscalYearStart: 13 })).toThrow("1 to 12, not 13");
  });

  it("steps over New Year", () => {
    expect(shiftPeriod("2026-Q4", 1)).toBe("2027-Q1");
    expect(shiftPeriod("2026-W53", 1)).toBe("2027-W01");
    expect(shiftPeriod("2027-W01", -1)).toBe("2026-W53");
    expect(shiftPeriod("2026-12", 2)).toBe("2027-02");
    expect(shiftPeriod("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftPeriod("2026", -30)).toBe("1996");
    expect(shiftPeriod("2026-Q2", -3, { fiscalYearStart: 10 })).toBe("2025-Q3");
  });

  it("goes back from each day's period to one that holds the day", () => {
    const american = { weekStartsOn: 0, minimalDays: 1, fiscalYearStart: 10 };
    for (const settings of [{}, american]) {
      for (let year = 2020; year < 2033; year++) {
        for (const day of ["01-01", "01-04", "06-30", "10-01", "12-28", "12-31"]) {
          for (const unit of ["day", "week", "month", "quarter", "year"] as const) {
            const date = `${year}-${day}`;
            const { start, end } = periodRange(periodOf(date, unit, settings), settings);
            expect(start <= date && date <= end, `${unit} of ${date}`).toBe(true);
          }
        }
      }
    }
  });

  it("refuses periods that don't exist", () => {
    for (const value of [
      "2025-W53",
      "2026-W00",
      "2026-W1",
      "2026-Q5",
      "2026-13",
      "26",
      "",
      "0000",
    ]) {
      expect(() => periodRange(value), value).toThrow("is not a period");
    }
  });
});

describe("resolveDatePreset", () => {
  it("counts today in the last 7 days, and leaves it out when told", () => {
    expect(resolveDatePreset("last-7-days", TODAY)).toEqual(range("2026-12-18", TODAY));
    expect(resolveDatePreset("last-7-days", TODAY, { completeDays: true })).toEqual(
      range("2026-12-17", "2026-12-23"),
    );
  });

  it("knows every preset of the list", () => {
    const dates = Object.fromEntries(
      dateRangePresets.map(({ id }) => {
        const found = resolveDatePreset(id, TODAY);
        return [id, `${found?.start} ${found?.end}`];
      }),
    );
    expect(dates).toEqual({
      today: "2026-12-24 2026-12-24",
      yesterday: "2026-12-23 2026-12-23",
      "last-7-days": "2026-12-18 2026-12-24",
      "last-14-days": "2026-12-11 2026-12-24",
      "last-30-days": "2026-11-25 2026-12-24",
      "last-90-days": "2026-09-26 2026-12-24",
      "this-week": "2026-12-21 2026-12-27",
      "last-week": "2026-12-14 2026-12-20",
      "this-month": "2026-12-01 2026-12-31",
      "last-month": "2026-11-01 2026-11-30",
      "this-quarter": "2026-10-01 2026-12-31",
      "last-quarter": "2026-07-01 2026-09-30",
      "this-year": "2026-01-01 2026-12-31",
      "last-year": "2025-01-01 2025-12-31",
      "year-to-date": "2026-01-01 2026-12-24",
    });
  });

  it("starts the week on the day it is told", () => {
    expect(resolveDatePreset("this-week", TODAY, { weekStartsOn: 0 })).toEqual(
      range("2026-12-20", "2026-12-26"),
    );
  });

  it("takes presets of one's own, before those of the same name", () => {
    const presets: DatePresetOption[] = [
      { id: "tomorrow", label: "Tomorrow", date: () => "2026-12-25" },
      { id: "today", label: "All so far", range: (today) => ({ start: null, end: today }) },
    ];
    expect(resolveDatePreset("tomorrow", TODAY, { presets })?.end).toBe("2026-12-25");
    expect(resolveDatePreset("today", TODAY, { presets })?.start).toBeNull();
    expect(resolveDatePreset("last-week", TODAY, { presets })?.start).toBe("2026-12-14");
    expect(resolveDatePreset("last-century", TODAY)).toBeNull();
  });
});

describe("previousPeriod", () => {
  it.each([
    ["a month so far", "2026-12-01", "2026-12-24", "2026-11-01", "2026-11-24"],
    ["a whole month", "2026-03-01", "2026-03-31", "2026-02-01", "2026-02-28"],
    ["a whole short month", "2026-02-01", "2026-02-28", "2026-01-01", "2026-01-31"],
    ["more days than the month before", "2026-03-01", "2026-03-30", "2026-02-01", "2026-02-28"],
    ["a whole quarter", "2026-10-01", "2026-12-31", "2026-07-01", "2026-09-30"],
    ["a quarter so far", "2026-10-01", "2026-12-24", "2026-07-01", "2026-09-24"],
    ["a year so far", "2026-01-01", "2026-12-24", "2025-01-01", "2025-12-24"],
    ["any other days", "2026-12-10", "2026-12-24", "2026-11-25", "2026-12-09"],
  ])("goes back by %s", (_, start, end, from, to) => {
    expect(previousPeriod(range(start, end))).toEqual(range(from, to));
  });

  it("goes by the unit when it is told", () => {
    const days = range("2026-03-01", "2026-03-30");
    expect(previousPeriod(days, "previous-period", { unit: "day" })).toEqual(
      range("2026-01-30", "2026-02-28"),
    );
    const week = range("2026-12-21", "2026-12-24");
    expect(previousPeriod(week, "previous-period", { unit: "week" })).toEqual(
      range("2026-12-14", "2026-12-17"),
    );
    const months = range("2026-04-01", "2026-06-30");
    expect(previousPeriod(months, "previous-period", { unit: "month" })).toEqual(
      range("2026-01-01", "2026-03-31"),
    );
  });

  it("keeps the dates for the year before, and turns 29 February into 28", () => {
    expect(previousPeriod(range("2028-02-01", "2028-02-29"), "previous-year")).toEqual(
      range("2027-02-01", "2027-02-28"),
    );
  });

  it("meets Mondays with Mondays for same weekdays", () => {
    const before = previousPeriod(range("2026-12-21", "2026-12-27"), "same-weekdays");
    expect(before).toEqual(range("2025-12-22", "2025-12-28"));
    expect(new Date(before?.start ?? "").getUTCDay()).toBe(1);
  });

  it("never overlaps with a long range", () => {
    const long = range("2024-06-01", "2026-12-24");
    for (const kind of ["previous-period", "previous-year", "same-weekdays"] as const) {
      expect((previousPeriod(long, kind)?.end ?? "") < long.start, kind).toBe(true);
    }
  });

  it("takes a single day for a day, also on the first of a month", () => {
    expect(previousPeriod(range("2026-12-01", "2026-12-01"))).toEqual(
      range("2026-11-30", "2026-11-30"),
    );
    // A month on its first day is still a month.
    expect(
      resolvePeriod({ preset: "this-month", compare: "previous-period" }, "2026-12-01")?.previous,
    ).toEqual(range("2026-11-01", "2026-11-01"));
  });

  it("comes to an end with 9999-12-31, which many databases write for no end", () => {
    const before = previousPeriod(range("2026-12-01", "9999-12-31"), "previous-year");
    expect(before?.end).toBe("2025-12-31");
  });

  it("has nothing before a range without a beginning", () => {
    expect(previousPeriod({ start: null, end: TODAY })).toBeNull();
  });
});

describe("resolvePeriod", () => {
  it("ends a running month today and compares it with as much of the one before", () => {
    expect(resolvePeriod({ preset: "this-month", compare: "previous-period" }, TODAY)).toEqual({
      current: range("2026-12-01", TODAY),
      previous: range("2026-11-01", "2026-11-24"),
      days: 24,
      partial: true,
    });
  });

  it("is complete without today", () => {
    const settings = { completeDays: true };
    const resolved = resolvePeriod({ preset: "this-month" }, TODAY, settings);
    expect(resolved).toMatchObject({ current: { end: "2026-12-23" }, partial: false });
    // There is no whole day yet on the first of a month.
    const first = resolvePeriod({ preset: "this-month" }, "2026-12-01", settings);
    expect(first).toMatchObject({ current: { end: "2026-12-01" }, days: 1, partial: true });
    expect(resolveDatePreset("year-to-date", "2026-01-01", settings)?.end).toBe("2026-01-01");
  });

  it("takes the 30 days before for the last 30 days, also when they begin with a month", () => {
    const value = { preset: "last-30-days", compare: "previous-period" } as const;
    expect(resolvePeriod(value, "2026-03-30")).toMatchObject({
      current: range("2026-03-01", "2026-03-30"),
      previous: range("2026-01-30", "2026-02-28"),
    });
  });

  it("leaves chosen dates as they are", () => {
    const chosen = range("2026-12-01", "2026-12-31");
    expect(resolvePeriod(chosen, TODAY)).toEqual({
      current: chosen,
      previous: null,
      days: 31,
      partial: true,
    });
    const compare = range("2020-01-01", "2020-01-31");
    expect(resolvePeriod({ ...chosen, compare }, "2027-01-01")).toMatchObject({
      previous: compare,
      partial: false,
    });
  });

  it("says so when it doesn't know the preset", () => {
    expect(resolvePeriod({ preset: "last-century" }, TODAY)).toBeNull();
  });
});

describe("bucketsFor", () => {
  it.each([
    [TODAY, TODAY, "hour"],
    ["2026-12-18", TODAY, "hour day"],
    ["2026-12-11", TODAY, "hour day week"],
    ["2026-11-25", TODAY, "day week"],
    ["2026-01-01", "2026-12-31", "day week month"],
    ["2020-01-01", "2026-12-31", "week month"],
    ["1950-01-01", "2026-12-31", "month"],
  ])("from %s to %s: %s", (start, end, buckets) => {
    expect(bucketsFor(range(start, end)).join(" ")).toBe(buckets);
  });

  it("falls back to months for an open range", () => {
    expect(bucketsFor({ start: null, end: TODAY })).toEqual(["month"]);
  });
});
