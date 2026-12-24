import { describe, expect, it, vi } from "vitest";
import { dateFieldOrder, formatDateRange } from "./date-format.js";
import { countRange, hasTakenDay, rangeLength, readDateRange } from "./date-range-text.js";
import type { DateRange } from "./date-utils.js";

const read = (text: string, locale = "en-GB", granularity: "day" | "month" | "minute" = "day") => {
  const range = readDateRange(text, {
    tokens: dateFieldOrder(locale, granularity),
    locale,
    now: "2026-12-10T10:00:00",
  });
  return range && `${range.start} ${range.end}`;
};

describe("readDateRange", () => {
  it.each([
    ["24/12/2026 – 28/12/2026"],
    ["24/12/2026-28/12/2026"],
    ["24-12-2026 - 28-12-2026"],
    ["2026-12-24/2026-12-28"],
    ["2026-12-24..2026-12-28"],
    ["2026-12-24\t2026-12-28"],
    ["2026-12-24\r\n2026-12-28"],
    ["24 Dec 2026 to 28 Dec 2026"],
    ["24 December until 28 December 2026"],
    ["24 – 28 December 2026"],
    ["24–28 Dec 2026"],
    ["24–28 December"],
    ["from 24 December to 28 December 2026"],
    ["between 24 and 28 December 2026"],
    ["24-12-2026 t/m 28-12-2026"],
  ])("reads %j", (text) => {
    expect(read(text)).toBe("2026-12-24 2026-12-28");
  });

  it("reads what Intl writes in other languages", () => {
    for (const locale of ["en-US", "en-GB", "de-DE", "fr-FR", "es-ES", "nl-NL", "ja-JP"]) {
      for (const [start, end] of [
        ["2026-12-24", "2026-12-28"],
        ["2026-10-24", "2026-12-28"],
        ["2026-12-24", "2027-01-03"],
      ] as const) {
        const text = formatDateRange({ start, end }, { locale, dateStyle: "long" });
        expect(read(text, locale), `${locale}: ${text}`).toBe(`${start} ${end}`);
      }
    }
  });

  it("passes over the word that begins it in other languages", () => {
    expect(read("du 24 au 28 décembre 2026", "fr-FR")).toBe("2026-12-24 2026-12-28");
    expect(read("vom 24. bis 28. Dezember 2026", "de-DE")).toBe("2026-12-24 2026-12-28");
    expect(read("May 24 – 28, 2027", "en-US")).toBe("2027-05-24 2027-05-28");
  });

  it("begins the year before when only the end names its year", () => {
    expect(read("24 December – 3 January 2030")).toBe("2029-12-24 2030-01-03");
  });

  it("reads times, and one day with two of them", () => {
    expect(read("24/12/2026 14:00 – 28/12/2026 10:00", "en-GB", "minute")).toBe(
      "2026-12-24T14:00 2026-12-28T10:00",
    );
    expect(read("24/12/2026 14:00 – 16:30", "en-GB", "minute")).toBe(
      "2026-12-24T14:00 2026-12-24T16:30",
    );
  });

  it("reads months", () => {
    expect(read("2026-12 – 2027-02", "en-GB", "month")).toBe("2026-12 2027-02");
    expect(read("12/2026 – 02/2027", "en-GB", "month")).toBe("2026-12 2027-02");
    expect(read("2026-12", "en-GB", "month")).toBeNull();
    expect(read("12/2026", "en-GB", "month")).toBeNull();
  });

  it.each([
    ["24-12-2026"],
    ["24 December 2026"],
    ["24 Dec 2026"],
    ["24-Dec"],
    ["from 24 December 2026"],
    ["2026-12-24"],
    ["24/12/26"],
    ["24"],
    ["to"],
    ["hello – world"],
    ["24/12/2026 –"],
    ["31/02/2026 – 28/12/2026"],
    ["1 to 5"],
  ])("finds no range in %j", (text) => {
    expect(read(text)).toBeNull();
  });
});

it("counts both ends", () => {
  expect(countRange({ start: "2026-12-24", end: "2026-12-28" })).toBe(5);
  expect(countRange({ start: "2026-11", end: "2027-01" })).toBe(3);
});

it("writes how long a range is", () => {
  expect(rangeLength({ start: "2026-12-24", end: "2026-12-24" }, "en-GB")).toBe("1 day");
  expect(rangeLength({ start: "2026-12", end: "2027-02" }, "en-GB")).toBe("3 months");
  expect(rangeLength({ start: "2026-12-24T14:00", end: "2026-12-28T10:00" }, "en-GB")).toMatch(
    /^3 days,? 20 hrs?$/,
  );
});

it("looks only at what is between the ends", () => {
  const range = { start: "2026-12-24", end: "2026-12-28" };
  expect(hasTakenDay(range, (day) => day === "2026-12-26")).toBe(true);
  expect(hasTakenDay(range, (day) => day === "2026-12-24" || day === "2026-12-28")).toBe(false);
  expect(hasTakenDay({ start: "2026-10", end: "2027-02" }, (month) => month === "2027-01")).toBe(
    true,
  );
});

it.each<[string, DateRange | string, boolean]>([
  ["a day between", "2026-12-25", true],
  ["the start", "2026-12-24", false],
  ["the end", "2026-12-28", false],
  ["days up to the start", { start: "2026-12-20", end: "2026-12-24" }, false],
  ["days from the end on", { start: "2026-12-28", end: null }, false],
  ["days that reach in", { start: null, end: "2026-12-25" }, true],
  ["days around all of it", { start: "2026-12-01", end: "2026-12-31" }, true],
  ["days written the wrong way round", { start: "2026-12-26", end: "2026-12-25" }, true],
  ["no day", { start: null, end: null }, false],
])("compares a list with what is between the ends: %s", (_, entry, isTaken) => {
  expect(hasTakenDay({ start: "2026-12-24", end: "2026-12-28" }, [entry])).toBe(isTaken);
});

it("doesn't count the days for a list, as a mistyped year is centuries away", () => {
  const steps = vi.spyOn(Date.prototype, "getUTCDate");
  expect(hasTakenDay({ start: "0226-12-24", end: "2026-12-28" }, ["2026-12-28"])).toBe(false);
  expect(steps.mock.calls.length).toBeLessThan(10);
  steps.mockRestore();
});
