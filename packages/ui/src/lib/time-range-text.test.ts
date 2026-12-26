import { describe, expect, it } from "vitest";
import {
  guessEnd,
  guessStart,
  lastEnd,
  movedEnd,
  readTimeRange,
  timeRangeLength,
} from "./time-range-text.js";

const day = { allowOvernight: false };
const night = { allowOvernight: true };

it("counts from the start to the end, over midnight only when allowed", () => {
  const shift = { start: "22:00", end: "06:30" };
  expect(timeRangeLength({ start: "09:00", end: "17:30" }, false)).toEqual({
    seconds: 8.5 * 3600,
    isNextDay: false,
  });
  expect(timeRangeLength(shift, false)).toBeNull();
  expect(timeRangeLength(shift, true)).toEqual({ seconds: 8.5 * 3600, isNextDay: true });
  // The same time again is a whole day, or none.
  expect(timeRangeLength({ start: "09:00", end: "09:00" }, true)?.seconds).toBe(86_400);
  expect(timeRangeLength({ start: "09:00", end: "09:00" }, false)).toBeNull();
  expect(timeRangeLength({ start: "09:00:10", end: "09:00:25" }, false)?.seconds).toBe(15);
});

it("finds the last end after a start", () => {
  expect(lastEnd("09:00", day)).toBe("23:59");
  expect(lastEnd("09:00", { ...day, max: "18:00" })).toBe("18:00");
  expect(lastEnd("09:00", { ...day, max: "18:00", maxDuration: 60 })).toBe("10:00");
  expect(lastEnd("09:00", night)).toBeUndefined();
  expect(lastEnd("22:00", { ...night, max: "06:00" })).toBe("06:00");
  expect(lastEnd("22:00", { ...night, maxDuration: 180 })).toBe("01:00");
});

it("moves the end along with the start, but not past the end of the day", () => {
  const work = { start: "09:00", end: "17:30" };
  expect(movedEnd(work, "10:15", day)).toBe("18:45");
  expect(movedEnd(work, "16:00", day)).toBeNull();
  expect(movedEnd(work, "16:00", night)).toBe("00:30");
  expect(movedEnd(work, "10:15", { ...day, max: "18:00" })).toBeNull();
  expect(movedEnd({ start: "17:30", end: "09:00" }, "18:00", day)).toBeNull();
  expect(movedEnd({ start: "09:00:30", end: "09:01:00" }, "10:00:45", day)).toBe("10:01:15");
});

it("leaves the end within limits that have the night between them", () => {
  const shift = { start: "22:00", end: "05:00" };
  const limits = { ...night, min: "22:00", max: "06:00" };
  expect(movedEnd(shift, "23:00", limits)).toBe("06:00");
  expect(movedEnd(shift, "23:30", limits)).toBeNull();
  // Back before the first time allowed.
  expect(
    movedEnd({ start: "14:00", end: "06:00" }, "13:00", { ...night, min: "06:00" }),
  ).toBeNull();
});

it("guesses the half of the day that people mean", () => {
  expect(
    ["07:00", "11:30", "12:00", "01:00", "06:45"].map((time) => guessStart(time, null)),
  ).toEqual(["07:00", "11:30", "12:00", "13:00", "18:45"]);
  expect(guessStart("09:00", "17:00")).toBe("09:00");
  expect(guessStart("01:00", "17:00")).toBe("13:00");
  expect(guessEnd("05:00", "09:00")).toBe("17:00");
  expect(guessEnd("12:00", "09:00")).toBe("12:00");
  expect(guessEnd("06:00", "22:00")).toBe("06:00");
  expect(guessEnd("09:00", "09:00")).toBe("21:00");
});

describe("a pasted text", () => {
  const read = (text: string, hourCycle: 12 | 24 = 12, locale = "en-US") => {
    const range = readTimeRange(text, { locale, hourCycle });
    return range && `${range.start}/${range.end}`;
  };
  it.each([
    ["9 to 5", "09:00/17:00"],
    ["9-5", "09:00/17:00"],
    ["from 9 to 5", "09:00/17:00"],
    ["9 – 5 pm", "09:00/17:00"],
    ["1–5pm", "13:00/17:00"],
    ["10 PM - 6 AM", "22:00/06:00"],
    ["11:30 am—1", "11:30/13:00"],
    ["9:00\t17:30", "09:00/17:30"],
  ])("reads %j on a clock to 12", (text, range) => {
    expect(read(text)).toBe(range);
  });
  it("reads a clock to 24 as it stands, in other languages too", () => {
    expect(read("9:00-17:30", 24, "en-GB")).toBe("09:00/17:30");
    expect(read("22.00 bis 6.00 Uhr", 24, "de")).toBe("22:00/06:00");
    expect(read("٠٩:٠٠ - ١٧:٣٠", 24, "ar-EG")).toBe("09:00/17:30");
  });
  it("wants two of them", () => {
    for (const text of ["", "9:30", "9 to", "24/12/2026 - 28/12/2026", "a to b", "9".repeat(80)])
      expect(read(text)).toBeNull();
  });
  it("adds seconds where they are asked for", () => {
    const options = { locale: "en-GB", hourCycle: 24, seconds: true } as const;
    expect(readTimeRange("9:00-17:30:05", options)).toEqual({ start: "09:00:00", end: "17:30:05" });
  });
});
