import { describe, expect, it } from "vitest";
import { clockChangeOn, closedSpans, gridSpan, slotLength, slotStarts } from "./time-grid-rows.js";

describe("the rows", () => {
  it("joins slots that would be lower than 24 px", () => {
    expect(slotLength(30, 48)).toBe(30);
    expect(slotLength(30, 32)).toBe(60);
    expect(slotLength(15, 48)).toBe(30);
    expect(slotLength(15, 96)).toBe(15);
    expect(slotLength(5, 72)).toBe(20);
    // 45 minutes are high enough, though they don't divide an hour.
    expect(slotLength(45, 48)).toBe(45);
    expect(slotLength(60, 10)).toBe(180);
    expect(slotLength(Number.NaN, 0)).toBe(1440);
  });

  it("keeps the hours inside one day, and at least one of them", () => {
    expect(gridSpan(8, 18)).toEqual({ start: 480, end: 1080 });
    expect(gridSpan(8.5, 12)).toEqual({ start: 510, end: 720 });
    expect(gridSpan(-3, 30)).toEqual({ start: 0, end: 1440 });
    expect(gridSpan(24, 4)).toEqual({ start: 1380, end: 1440 });
  });

  it("starts the slots at the first hour, and ends with a shorter one", () => {
    expect(slotStarts({ start: 480, end: 600 }, 45)).toEqual([480, 525, 570]);
  });
});

describe("closedSpans", () => {
  const day = { start: 480, end: 1200 };
  const lunch = [
    { start: "13:00", end: "17:00" },
    { start: "09:00", end: "12:00" },
  ];

  it("gives what lies around and between the hours", () => {
    expect(closedSpans("2026-12-24", lunch, day)).toEqual([
      { start: 480, end: 540 },
      { start: 720, end: 780 },
      { start: 1020, end: 1200 },
    ]);
    expect(closedSpans(undefined, [{ start: "00:00", end: "24:00" }], day)).toEqual([]);
  });

  it("takes the weekday's own, and closes a day without any", () => {
    // 24 December 2026 is a Thursday.
    expect(closedSpans("2026-12-24", { 4: [{ start: "08:00", end: "20:00" }] }, day)).toEqual([]);
    expect(closedSpans("2026-12-25", { 4: lunch }, day)).toEqual([day]);
  });

  it("carries a night over to the next morning", () => {
    const night = { 4: [{ start: "19:00", end: "09:00" }] };
    expect(closedSpans("2026-12-24", night, day)).toEqual([{ start: 480, end: 1140 }]);
    expect(closedSpans("2026-12-25", night, day)).toEqual([{ start: 540, end: 1200 }]);
  });

  it("refuses what is no time", () => {
    expect(() => closedSpans("2026-12-24", [{ start: "9", end: "17:00" }], day)).toThrow(/09:00/);
  });
});

describe("clockChangeOn", () => {
  it("finds the hour that is missing and the one that comes twice", () => {
    expect(clockChangeOn("2026-03-29", "Europe/Berlin")).toMatchObject({
      kind: "missing",
      start: 120,
      end: 180,
    });
    expect(clockChangeOn("2026-10-25", "Europe/Berlin")).toMatchObject({
      kind: "repeated",
      start: 120,
      end: 180,
      at: "2026-10-25T01:00:00.000Z",
    });
    expect(clockChangeOn("2026-12-24", "Europe/Berlin")).toBeNull();
    expect(clockChangeOn("2026-12-24", "UTC")).toBeNull();
  });

  it("knows changes at midnight and those of half an hour", () => {
    expect(clockChangeOn("2026-03-29", "Asia/Beirut")).toMatchObject({
      kind: "missing",
      start: 0,
      end: 60,
    });
    expect(clockChangeOn("2026-10-24", "Asia/Beirut")).toMatchObject({
      kind: "repeated",
      start: 1380,
      end: 1440,
    });
    expect(clockChangeOn("2026-10-25", "Asia/Beirut")).toBeNull();
    expect(clockChangeOn("2026-10-04", "Australia/Lord_Howe")).toMatchObject({
      kind: "missing",
      start: 120,
      end: 150,
    });
  });
});
