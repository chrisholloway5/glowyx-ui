import { describe, expect, it } from "vitest";
import { formatClock, isoDuration, parseClock, spokenTime } from "./media-time.js";

const noTimes = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -1];

describe("formatClock", () => {
  it.each([
    [0, "0:00"],
    [7, "0:07"],
    [247, "4:07"],
    [754, "12:34"],
    [3600, "1:00:00"],
    [3847, "1:04:07"],
    [360_000, "100:00:00"],
  ])("writes %d seconds as %s", (seconds, clock) => {
    expect(formatClock(seconds)).toBe(clock);
  });

  it("never shows a second before it has passed", () => {
    expect(formatClock(59.9)).toBe("0:59");
    expect(formatClock(3599.99)).toBe("59:59");
  });

  it("shows the second a player was sent to, though the player says a hair less", () => {
    expect(formatClock(9.999999)).toBe("0:10");
    expect(formatClock(-0.0000001)).toBe("0:00");
    expect(formatClock(-0)).toBe("0:00");
  });

  it("takes as many places as a total with hours", () => {
    expect(formatClock(247, { hours: true })).toBe("0:04:07");
    expect(formatClock(0, { hours: true })).toBe("0:00:00");
    expect(formatClock(3847, { hours: false })).toBe("1:04:07");
  });

  it("writes tenths, rounded down too", () => {
    expect(formatClock(247.38, { tenths: true })).toBe("4:07.3");
    expect(formatClock(59.96, { tenths: true })).toBe("0:59.9");
    expect(formatClock(247, { tenths: true })).toBe("4:07.0");
    for (let tenth = 0; tenth < 6000; tenth++) {
      expect(formatClock(tenth / 10, { tenths: true }).at(-1)).toBe(String(tenth % 10));
    }
  });

  it.each(noTimes)("is empty for %d, a film without metadata or a live one", (seconds) => {
    expect(formatClock(seconds)).toBe("-:--");
    expect(formatClock(seconds, { hours: true, tenths: true })).toBe("-:--");
  });
});

describe("spokenTime", () => {
  it("says the time in the locale's words", () => {
    expect(spokenTime(247, "en-US")).toBe("4 minutes 7 seconds");
    expect(spokenTime(3661, "en-US")).toBe("1 hour 1 minute 1 second");
    expect(spokenTime(247, "de-DE")).toBe("4 Minuten, 7 Sekunden");
  });

  it("leaves out what is nothing, but says that no time has passed", () => {
    expect(spokenTime(3600, "en-US")).toBe("1 hour");
    expect(spokenTime(3607, "en-US")).toBe("1 hour 7 seconds");
    expect(spokenTime(0.4, "en-US")).toBe("0 seconds");
  });

  it("says the same second as the clock", () => {
    expect(spokenTime(59.9, "en-US")).toBe("59 seconds");
    expect(spokenTime(9.999999, "en-US")).toBe("10 seconds");
  });

  it.each(noTimes)("says nothing for %d", (seconds) => {
    expect(spokenTime(seconds, "en-US")).toBe("");
  });
});

describe("isoDuration", () => {
  it.each([
    [247, "PT4M7S"],
    [247.9, "PT4M7S"],
    [3600, "PT1H"],
    [3607, "PT1H7S"],
    [0, "PT0S"],
  ])("writes %d seconds as %s", (seconds, duration) => {
    expect(isoDuration(seconds)).toBe(duration);
  });

  it.each(noTimes)("gives none for %d, so that no wrong attribute is written", (seconds) => {
    expect(isoDuration(seconds)).toBeUndefined();
  });
});

describe("parseClock", () => {
  it("undoes formatClock", () => {
    for (const seconds of [0, 7, 59, 60, 247, 3599, 3600, 3847, 360_000]) {
      expect(parseClock(formatClock(seconds))).toBe(seconds);
      expect(parseClock(formatClock(seconds, { hours: true }))).toBe(seconds);
    }
    expect(parseClock(formatClock(247.3, { tenths: true }))).toBeCloseTo(247.3, 9);
  });

  it.each([
    [" 4:07 ", 247],
    ["04:07", 247],
    ["90", 90],
    ["90:00", 5400],
    ["00:04:07.250", 247.25],
    ["0:07,5", 7.5],
    ["４：０７", 247],
  ])("reads %j as people type it", (text, seconds) => {
    expect(parseClock(text)).toBe(seconds);
  });

  it.each(["", "-:--", "-4:07", "4:7", "4:75", "1:60:00", "4:07:", ":07", "1:2:3:4", "4m", "1e3"])(
    "gives undefined for %j",
    (text) => {
      expect(parseClock(text)).toBeUndefined();
    },
  );
});
