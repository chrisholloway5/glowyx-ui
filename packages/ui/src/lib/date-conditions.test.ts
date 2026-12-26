import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type DateFilterValue,
  dateFilterDays,
  dateFilterRange,
  describeDateFilter,
  isWholeDateFilter,
  matchesDateFilter,
} from "./date-conditions.js";

const today = "2026-12-24";
const context = { today, timeZone: "America/New_York" };
const matches = (
  value: DateFilterValue | null,
  ...cells: Parameters<typeof matchesDateFilter>[1][]
) => cells.map((cell) => matchesDateFilter(value, cell, context));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("runs on a server, where there is no window", () => {
  for (const name of ["window", "document", "navigator"]) vi.stubGlobal(name, undefined);
  expect(matches({ operator: "is", date: today }, today)).toEqual([true]);
});

it("leaves the day itself out of before and after, and has both ends of between", () => {
  const cells = ["2026-12-23", "2026-12-24", "2026-12-25"];
  expect(matches({ operator: "before", date: today }, ...cells)).toEqual([true, false, false]);
  expect(matches({ operator: "after", date: today }, ...cells)).toEqual([false, false, true]);
  expect(matches({ operator: "is", date: today }, ...cells)).toEqual([false, true, false]);
  const between = { operator: "between", start: "2026-12-24", end: "2026-12-23" };
  expect(matches(between, ...cells, "2026-12-22")).toEqual([true, true, false, false]);
});

it.each([
  [{ operator: "last", amount: 7 }, "2026-12-18", today],
  [{ operator: "last", amount: 1 }, today, today],
  [{ operator: "last", amount: 2, unit: "week" }, "2026-12-11", today],
  [{ operator: "last", amount: 1, unit: "month" }, "2026-11-25", today],
  [{ operator: "next", amount: 7, unit: "day" }, today, "2026-12-30"],
  [{ operator: "next", amount: 1, unit: "year" }, today, "2027-12-23"],
  [{ operator: "older", amount: 30, unit: "day" }, null, "2026-11-23"],
  [{ operator: "older", amount: 1, unit: "month" }, null, "2026-11-23"],
  [{ operator: "before", date: today }, null, "2026-12-23"],
  [{ operator: "after", date: today }, "2026-12-25", null],
] satisfies [DateFilterValue, string | null, string | null][])(
  "%j is %s to %s",
  (value, start, end) => {
    expect(dateFilterDays(value, { today })).toEqual({ start, end });
  },
);

describe("cells with a time", () => {
  it("counts a day in the given zone", () => {
    // 23:30 on the 24th in New York, and 04:30 on the 25th in UTC.
    const late = "2026-12-25T04:30:00Z";
    const is = { operator: "is", date: today };
    expect(matches(is, late, Date.parse(late), new Date(late))).toEqual([true, true, true]);
    expect(matchesDateFilter(is, late, { today, timeZone: "UTC" })).toBe(false);
    // What a clock without a zone showed.
    expect(matches(is, "2026-12-24T23:59")).toEqual([true]);
  });

  it("reads a time without a zone as databases write it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const is = { operator: "is", date: today };
    const cells = ["2026-12-24T23:59:59.123", "2026-12-24T23:59:59.123456", "2026-12-24 23:59:59"];
    expect(matches(is, ...cells)).toEqual([true, true, true]);
    expect(warn).not.toHaveBeenCalled();
  });

  it("gives a range whose end does not belong to it, also for a day of 25 hours", () => {
    expect(dateFilterRange({ operator: "is", date: "2026-11-01" }, context)).toEqual({
      from: "2026-11-01T04:00:00.000Z",
      before: "2026-11-02T05:00:00.000Z",
    });
    expect(dateFilterRange({ operator: "before", date: today }, context)).toEqual({
      from: null,
      before: "2026-12-24T05:00:00.000Z",
    });
    expect(dateFilterRange({ operator: "empty" }, context)).toBeNull();
  });
});

it("matches everything for a half-filled condition, and for an operator it doesn't know", () => {
  const halves: (DateFilterValue | null)[] = [
    null,
    { operator: "is" },
    { operator: "before", date: "2026-02-30" },
    { operator: "between", start: today },
    { operator: "last", amount: 0 },
    { operator: "last", amount: 1.5 },
    { operator: "last", amount: 7, unit: "moon" as "day" },
    { operator: "this-fiscal-year" },
    { operator: "constructor" },
  ];
  for (const value of halves) {
    expect(matches(value, today, null), JSON.stringify(value)).toEqual([true, true]);
    expect(dateFilterRange(value, context)).toBeNull();
    expect(isWholeDateFilter(value)).toBe(false);
  }
});

it("matches cells without a date only for empty, and warns once of one it can't read", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const cells = [null, undefined, "", today];
  expect(matches({ operator: "empty" }, ...cells)).toEqual([true, true, true, false]);
  expect(matches({ operator: "not-empty" }, ...cells)).toEqual([false, false, false, true]);
  expect(matches({ operator: "before", date: "2030-01-01" }, ...cells)).toEqual([
    false,
    false,
    false,
    true,
  ]);
  expect(warn).not.toHaveBeenCalled();
  const broken = ["24/12/2026", new Date(Number.NaN), "2026-02-30"];
  expect(matches({ operator: "empty" }, ...broken)).toEqual([true, true, true]);
  expect(matches({ operator: "after", date: "2000-01-01" }, ...broken)).toEqual([
    false,
    false,
    false,
  ]);
  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn.mock.calls[0]?.[0]).toContain('"24/12/2026"');
});

it("doesn't take an unknown zone for a broken cell", () => {
  const zone = { today, timeZone: "Mars/Olympus" };
  expect(() => matchesDateFilter({ operator: "empty" }, "2026-12-24T10:00:00Z", zone)).toThrow(
    "Mars/Olympus",
  );
});

describe("describeDateFilter", () => {
  const say = (value: DateFilterValue | null) => describeDateFilter(value, { locale: "en-GB" });

  it("writes the sentence for a chip", () => {
    expect(say({ operator: "before", date: today })).toBe("is before 24 December 2026");
    expect(say({ operator: "between", start: today, end: "2026-12-01" })).toBe(
      "is between 1 December 2026 and 24 December 2026",
    );
    expect(say({ operator: "last", amount: 7 })).toBe("is in the last 7 days");
    expect(say({ operator: "next", amount: 1, unit: "month" })).toBe("is in the next 1 month");
    expect(say({ operator: "older", amount: 30, unit: "day" })).toBe("is more than 30 days ago");
    expect(say({ operator: "not-empty" })).toBe("is not empty");
  });

  it("says nothing of half a condition, and an unknown one by its name", () => {
    expect(say(null)).toBe("");
    expect(say({ operator: "before" })).toBe("");
    // An address can hold any JSON.
    expect(say(JSON.parse("{}"))).toBe("");
    expect(say({ operator: "this-fiscal-year" })).toBe("this-fiscal-year");
    expect(say({ operator: "constructor" })).toBe("constructor");
  });

  it("speaks other languages with your words and Intl's dates", () => {
    const german = {
      locale: "de-DE",
      labels: {
        before: (date: string) => `ist vor dem ${date}`,
        last: (period: string) => `ist in den letzten ${period}n`,
      },
    };
    expect(describeDateFilter({ operator: "before", date: today }, german)).toBe(
      "ist vor dem 24. Dezember 2026",
    );
    expect(describeDateFilter({ operator: "last", amount: 7 }, german)).toBe(
      "ist in den letzten 7 Tagen",
    );
  });
});
