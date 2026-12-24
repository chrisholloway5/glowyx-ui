import { afterEach, describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  addYears,
  clampDate,
  compareDates,
  daysBetween,
  daysOfMonth,
  isInDateRange,
  isPlainDate,
  matchesDate,
  minutesToTime,
  monthOf,
  monthRows,
  orderDateRange,
  parseTime,
  roundTime,
  startOfWeek,
  timeToMinutes,
  weekendOf,
  weekOf,
  weekStartOf,
} from "./date-utils.js";

const zone = process.env.TZ;
afterEach(() => {
  if (zone === undefined) delete process.env.TZ;
  else process.env.TZ = zone;
});

describe("isPlainDate", () => {
  it("takes real days only", () => {
    for (const date of ["2026-12-24", "2028-02-29", "0001-01-01", "9999-12-31"]) {
      expect(isPlainDate(date), date).toBe(true);
    }
  });

  it("refuses days that don't exist and other forms", () => {
    for (const value of [
      "2026-02-30",
      "2026-02-29",
      "1900-02-29",
      "2026-2-3",
      "2026-13-01",
      "2026-00-10",
      "2026-04-00",
      "0000-01-01",
      "2026-12-24T00:00",
      " 2026-12-24",
      "2026-12-24\n",
      "",
      null,
      undefined,
      20261224,
      new Date(0),
    ]) {
      expect(isPlainDate(value), String(value)).toBe(false);
    }
  });
});

describe("steps", () => {
  it("adds days over the ends of months and years", () => {
    expect(addDays("2026-12-24", 8)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(addDays("2026-12-24", 0)).toBe("2026-12-24");
  });

  it("lands on the last day of a shorter month, and counts from where it started", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2026-01-31", 2)).toBe("2026-03-31");
    expect(addMonths("2026-03-31", -1)).toBe("2026-02-28");
    expect(addMonths("2026-01-15", -1)).toBe("2025-12-15");
    expect(addMonths("2026-11-30", 14)).toBe("2028-01-30");
    expect(addYears("2028-02-29", 1)).toBe("2029-02-28");
    expect(addYears("2028-02-29", 4)).toBe("2032-02-29");
  });

  it("steps a month as well as a day", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(addYears("2026-12", -1)).toBe("2025-12");
  });

  it("keeps the years 1 to 99 in the first century", () => {
    expect(addDays("0026-12-31", 1)).toBe("0027-01-01");
    expect(addMonths("0099-12-31", 1)).toBe("0100-01-31");
    expect(monthRows("0026-02", 1).flat()).toContain("0026-02-28");
    expect(daysBetween("0026-01-01", "0027-01-01")).toBe(365);
    expect(daysOfMonth("0004-02")).toHaveLength(29);
  });

  it("stops at the first and the last day the format can write", () => {
    expect(addDays("9999-12-31", 1)).toBe("9999-12-31");
    expect(addDays("0001-01-01", -1)).toBe("0001-01-01");
    expect(addMonths("9999-12-15", 1)).toBe("9999-12-15");
    expect(addMonths("0001-01", -1)).toBe("0001-01");
  });

  it("names a value that is no date instead of giving another day", () => {
    expect(() => addDays("2026-02-30", 1)).toThrow('"2026-02-30" is not a date');
    expect(() => addMonths("2026-13", 1)).toThrow(RangeError);
    expect(() => monthOf("24/12/2026")).toThrow(RangeError);
    expect(() => timeToMinutes("24:00")).toThrow('"24:00" is not a time');
    expect(() => roundTime("2026-02-30T10:07", 15)).toThrow('"2026-02-30" is not a date');
    expect(() => roundTime("T10:07", 15)).toThrow(RangeError);
  });

  it("refuses NaN instead of writing it into a text", () => {
    expect(() => addDays("2026-12-24", Number.NaN)).toThrow(RangeError);
    expect(() => addMonths("2026-12-24", Number.NaN)).toThrow(RangeError);
    expect(() => addYears("2026-12", Number.NaN)).toThrow(RangeError);
    expect(() => minutesToTime(Number.NaN)).toThrow(RangeError);
  });
});

it("gives the same results in every zone", () => {
  const results = ["UTC", "Pacific/Kiritimati", "America/Los_Angeles", "Europe/London"].map(
    (tz) => {
      process.env.TZ = tz;
      return {
        // The clocks change on 29 March in London and on 8 March in Los Angeles.
        days: ["2026-03-07", "2026-03-08", "2026-03-28", "2026-03-29", "2026-12-31"].map((date) =>
          addDays(date, 1),
        ),
        months: addMonths("2026-01-31", 1),
        between: daysBetween("2026-03-01", "2026-11-30"),
        week: weekOf("2027-01-01"),
        start: startOfWeek("2026-03-29", 1),
        rows: monthRows("2026-03", 0),
      };
    },
  );
  expect(results[0]?.days).toEqual([
    "2026-03-08",
    "2026-03-09",
    "2026-03-29",
    "2026-03-30",
    "2027-01-01",
  ]);
  for (const result of results) expect(result).toEqual(results[0]);
  // That the zone really changed.
  process.env.TZ = "Pacific/Kiritimati";
  expect(new Date("2026-01-01T00:00Z").getHours()).toBe(14);
});

describe("comparing", () => {
  it("counts days between, and orders", () => {
    expect(daysBetween("2026-12-24", "2026-12-25")).toBe(1);
    expect(daysBetween("2026-12-24", "2025-12-24")).toBe(-365);
    expect(["2026-12-24", "2025-01-01", "2026-02-03"].sort(compareDates)).toEqual([
      "2025-01-01",
      "2026-02-03",
      "2026-12-24",
    ]);
    expect(compareDates("2026-12-24", "2026-12-24")).toBe(0);
  });

  it("clamps, with either limit missing", () => {
    expect(clampDate("2026-12-24", "2027-01-01", "2027-02-01")).toBe("2027-01-01");
    expect(clampDate("2026-12-24", undefined, "2026-12-01")).toBe("2026-12-01");
    expect(clampDate("2026-12-24", null, null)).toBe("2026-12-24");
    for (const date of ["2026-01-01", "2026-06-15", "2026-12-24"]) {
      expect(clampDate(date, "2026-07-01", "2026-06-01")).toBe("2026-07-01");
    }
  });
});

describe("weeks", () => {
  it("finds the first day of the week", () => {
    expect(startOfWeek("2026-12-24", 1)).toBe("2026-12-21");
    expect(startOfWeek("2026-12-24", 0)).toBe("2026-12-20");
    expect(startOfWeek("2026-12-24", 6)).toBe("2026-12-19");
    expect(startOfWeek("2026-12-24", 4)).toBe("2026-12-24");
    expect(startOfWeek("1969-12-31", 1)).toBe("1969-12-29");
  });

  it.each([
    ["en-US", 0],
    ["en-GB", 1],
    ["ar-EG", 6],
    ["ar", 6],
    ["pt-BR", 0],
    ["en", 0],
    ["de", 1],
    ["dv-MV", 5],
    ["zz", 1],
    ["en-001", 1],
    ["en-US-u-fw-mon", 1],
    ["en-US-u-rg-gbzzzz", 1],
  ])("starts the week for %s on %i", (locale, day) => {
    expect(weekStartOf(locale)).toBe(day);
    expect(weekStartOf([locale, "fr"])).toBe(day);
    expect(weekStartOf(new Intl.Locale(locale))).toBe(day);
  });

  it("knows the days off", () => {
    expect(weekendOf("en-GB")).toEqual([6, 0]);
    expect(weekendOf("ar-EG")).toEqual([5, 6]);
    expect(weekendOf("fa-IR")).toEqual([5]);
    expect(weekendOf("hi-IN")).toEqual([0]);
    expect(weekendOf("zz")).toEqual([6, 0]);
  });

  it("takes the environment's locale without one", () => {
    const { locale } = new Intl.DateTimeFormat().resolvedOptions();
    expect(weekStartOf()).toBe(weekStartOf(locale));
  });

  it("counts ISO weeks around New Year", () => {
    // The weeks of 31 December and of 1 January after it.
    const expected: Record<number, [string, string]> = {
      2020: ["2020-53", "2020-53"],
      2021: ["2021-52", "2021-52"],
      2022: ["2022-52", "2022-52"],
      2023: ["2023-52", "2024-1"],
      2024: ["2025-1", "2025-1"],
      2025: ["2026-1", "2026-1"],
      2026: ["2026-53", "2026-53"],
      2027: ["2027-52", "2027-52"],
      2028: ["2028-52", "2029-1"],
      2029: ["2030-1", "2030-1"],
      2030: ["2031-1", "2031-1"],
      2031: ["2032-1", "2032-1"],
      2032: ["2032-53", "2032-53"],
    };
    const text = (date: string) => {
      const { year, week } = weekOf(date);
      return `${year}-${week}`;
    };
    for (const [year, weeks] of Object.entries(expected)) {
      expect([text(`${year}-12-31`), text(`${Number(year) + 1}-01-01`)], year).toEqual(weeks);
    }
    expect(text("2026-12-24")).toBe("2026-52");
  });

  it("counts as the US does", () => {
    const us = { weekStartsOn: 0, minimalDays: 1 };
    expect(weekOf("2026-12-26", us)).toEqual({ year: 2026, week: 52 });
    expect(weekOf("2026-12-27", us)).toEqual({ year: 2027, week: 1 });
    expect(weekOf("2027-01-03", us)).toEqual({ year: 2027, week: 2 });
  });
});

describe("months", () => {
  it.each([
    ["2026-02", 0, 4],
    ["2026-02", 1, 5],
    ["2026-08", 1, 6],
    ["2026-08", 6, 5],
    ["2026-12", 1, 5],
  ])("builds the rows of %s with first day %i", (month, weekStartsOn, count) => {
    expect(monthRows(month, weekStartsOn)).toHaveLength(count);
  });

  it("has every day once, in whole weeks, for each first day of the week", () => {
    for (let first = 0; first < 7; first++) {
      for (const month of daysOfMonth("2026-01").slice(0, 12)) {
        const name = `2026-${month.slice(-2)}`;
        const rows = monthRows(name, first);
        const days = rows.flat();
        expect(
          rows.every((row) => row.length === 7 && row[0] === startOfWeek(row[3] ?? "", first)),
        ).toBe(true);
        expect(days.filter((date) => monthOf(date) === name)).toEqual(daysOfMonth(name));
        expect(days.every((date, i) => i === 0 || date === addDays(days[i - 1] ?? "", 1))).toBe(
          true,
        );
        expect(rows[0]?.some((date) => monthOf(date) === name)).toBe(true);
        expect(rows.at(-1)?.some((date) => monthOf(date) === name)).toBe(true);
      }
    }
  });

  it("gives the month of a day and of a date-time", () => {
    expect(monthOf("2026-12-24")).toBe("2026-12");
    expect(monthOf("2026-12-24T14:30")).toBe("2026-12");
  });
});

describe("ranges", () => {
  it("puts the earlier day first", () => {
    const range = { start: "2026-12-28", end: "2026-12-24" };
    expect(orderDateRange(range)).toEqual({ start: "2026-12-24", end: "2026-12-28" });
    expect(orderDateRange({ start: "2026-12-28", end: null })).toEqual({
      start: "2026-12-28",
      end: null,
    });
  });

  it("holds both ends, an open side, and nothing when it is empty", () => {
    const range = { start: "2026-12-24", end: "2026-12-28" };
    expect(isInDateRange("2026-12-24", range)).toBe(true);
    expect(isInDateRange("2026-12-28", range)).toBe(true);
    expect(isInDateRange("2026-12-29", range)).toBe(false);
    expect(isInDateRange("2030-01-01", { start: "2026-12-24", end: null })).toBe(true);
    expect(isInDateRange("2026-12-23", { start: "2026-12-24", end: null })).toBe(false);
    expect(isInDateRange("2026-12-24", { start: null, end: null })).toBe(false);
  });

  it("matches by a function, or by days and ranges", () => {
    const list = ["2026-12-01", { start: "2026-12-24", end: "2026-12-26" }];
    expect(matchesDate("2026-12-01", list)).toBe(true);
    expect(matchesDate("2026-12-25", list)).toBe(true);
    expect(matchesDate("2026-12-02", list)).toBe(false);
    expect(matchesDate("2026-12-02", (date) => date.endsWith("02"))).toBe(true);
    expect(matchesDate("2026-12-02", undefined)).toBe(false);
  });
});

describe("times", () => {
  it("reads times on a 24-hour clock", () => {
    expect(parseTime("14:30")).toEqual({ hours: 14, minutes: 30, seconds: 0 });
    expect(parseTime("00:00:05")).toEqual({ hours: 0, minutes: 0, seconds: 5 });
    for (const time of ["24:00", "9:30", "09:60", "09:30:60", "0930", "", null]) {
      expect(parseTime(time), String(time)).toBeNull();
    }
  });

  it("turns times into minutes and back, round midnight", () => {
    expect(timeToMinutes("14:30:59")).toBe(870);
    expect(minutesToTime(870)).toBe("14:30");
    expect(minutesToTime(1440)).toBe("00:00");
    expect(minutesToTime(-30)).toBe("23:30");
  });

  it("rounds to a step", () => {
    expect(roundTime("14:07", 15)).toBe("14:00");
    expect(roundTime("14:08", 15)).toBe("14:15");
    expect(roundTime("14:01", 15, "up")).toBe("14:15");
    expect(roundTime("14:00:01", 15, "up")).toBe("14:15");
    expect(roundTime("14:14", 15, "down")).toBe("14:00");
    expect(roundTime("14:15", 15, "up")).toBe("14:15");
  });

  it("goes into the next day only when it knows the day", () => {
    expect(roundTime("2026-12-31T23:55", 15)).toBe("2027-01-01T00:00");
    expect(roundTime("2026-12-31T14:07", 15)).toBe("2026-12-31T14:00");
    expect(roundTime("23:55", 15)).toBe("23:45");
    expect(roundTime("23:55", 15, "up")).toBe("23:45");
    // The last day has no next one, and midnight of the same day would be earlier.
    expect(roundTime("9999-12-31T23:55", 15)).toBe("9999-12-31T23:45");
  });
});
