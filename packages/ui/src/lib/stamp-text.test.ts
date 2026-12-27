import { describe, expect, it } from "vitest";
import { dayText, stampOf } from "./stamp-text.js";

describe("stamp text", () => {
  it("reads a moment, and nothing for what is none", () => {
    expect(stampOf("2026-05-03T10:00:00Z")).toBe(Date.parse("2026-05-03T10:00:00Z"));
    expect(stampOf(new Date(5))).toBe(5);
    expect(stampOf(0)).toBe(0);
    for (const none of [null, undefined, "", "soon", Number.NaN, 1e20, 1e15, -1e14]) {
      expect(stampOf(none)).toBeNull();
    }
  });

  it("writes a day, with the year of another one, by the clock of the zone", () => {
    const at = { locale: "en-GB", timeZone: "UTC", now: "2026-01-01T03:00:00Z" };
    const eve = Date.parse("2025-12-31T23:30:00Z");
    expect(dayText(Date.parse("2026-05-03T10:00:00Z"), at)).toBe("3 May");
    expect(dayText(eve, at)).toBe("31 December 2025");
    expect(dayText(eve, at, "short")).toBe("31 Dec 2025");
    expect(dayText(eve, { ...at, timeZone: "Asia/Tokyo" })).toBe("1 January");
    // Both are still in last year there.
    expect(dayText(eve, { ...at, timeZone: "America/Los_Angeles" })).toBe("31 December");
    expect(dayText(eve, { ...at, now: "soon" })).toMatch(/^31 December/);
  });
});
