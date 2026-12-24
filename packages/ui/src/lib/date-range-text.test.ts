import { describe, expect, it } from "vitest";
import { dateFieldOrder, formatDateRange } from "./date-format.js";
import { countRange, hasTakenDay, rangeLength, readDateRange } from "./date-range-text.js";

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
});
