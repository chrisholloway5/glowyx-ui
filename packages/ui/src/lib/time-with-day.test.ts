import { describe, expect, it } from "vitest";
import { timeWithDay } from "./time-with-day.js";

describe("timeWithDay", () => {
  const now = Date.parse("2026-05-04T10:00:00Z");
  it.each([
    ["2026-05-04T22:00:00Z", "22:00"],
    ["2026-05-04T22:01:00Z", "Mon 22:01"],
    ["2026-05-03T21:00:00Z", "Sun 21:00"],
    ["2026-05-10T10:00:00Z", "Sun 10:00"],
  ])("writes %s as %s", (moment, text) => {
    expect(timeWithDay(moment, { now, locale: "en-GB", timeZone: "UTC" })).toBe(text);
  });

  it("writes the date after six days, and no day while the time is not known", () => {
    const options = { locale: "en-GB", timeZone: "UTC" };
    expect(timeWithDay("2026-05-14T22:00:00Z", { now, ...options })).toMatch(/^14 May.* 22:00$/);
    expect(timeWithDay("2026-05-14T22:00:00Z", { now: null, ...options })).toBe("22:00");
  });
});
