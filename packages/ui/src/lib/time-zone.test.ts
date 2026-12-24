import { afterEach, describe, expect, it, vi } from "vitest";
import {
  dayBounds,
  epochOf,
  isSameTimeZone,
  localTimeZone,
  nextClockChange,
  timeZoneLabel,
  timeZoneOffset,
  timeZones,
  toInstant,
  toWallTime,
} from "./time-zone.js";

const HOUR = 3_600_000;
const hoursOf = (date: string, zone: string) => {
  const { start, end } = dayBounds(date, zone);
  return (Date.parse(end) - Date.parse(start)) / HOUR;
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("toInstant", () => {
  it("reads a wall time in its zone, whatever zone the computer is in", () => {
    expect(toInstant("2026-12-24T14:30", "Europe/Berlin")).toBe("2026-12-24T13:30:00.000Z");
    expect(toInstant("2026-12-24T14:30:05", "Asia/Kathmandu")).toBe("2026-12-24T08:45:05.000Z");
    expect(toInstant("2026-12-24T14:30", "UTC")).toBe("2026-12-24T14:30:00.000Z");
  });

  it("moves 02:30 to 03:30 on the day clocks go forward, and rejects it when asked", () => {
    const wall = "2026-03-29T02:30";
    const read = (pick?: "compatible" | "earlier" | "later") =>
      toWallTime(toInstant(wall, "Europe/Berlin", { pick }), "Europe/Berlin");
    expect(read()).toBe("2026-03-29T03:30");
    expect(read("later")).toBe("2026-03-29T03:30");
    expect(read("earlier")).toBe("2026-03-29T01:30");
    expect(() => toInstant(wall, "Europe/Berlin", { pick: "reject" })).toThrow(
      "2026-03-29T02:30 doesn't exist in Europe/Berlin",
    );
  });

  it("tells the two 02:30s apart on the day clocks go back", () => {
    const wall = "2026-10-25T02:30";
    expect(toInstant(wall, "Europe/Berlin")).toBe("2026-10-25T00:30:00.000Z");
    expect(toInstant(wall, "Europe/Berlin", { pick: "earlier" })).toBe("2026-10-25T00:30:00.000Z");
    expect(toInstant(wall, "Europe/Berlin", { pick: "later" })).toBe("2026-10-25T01:30:00.000Z");
    expect(() => toInstant(wall, "Europe/Berlin", { pick: "reject" })).toThrow("comes twice");
  });

  it("accepts an ordinary time with reject, on the hours beside a change too", () => {
    for (const time of ["2026-03-29T01:59", "2026-03-29T03:00", "2026-10-25T03:00"]) {
      const at = toInstant(time, "Europe/Berlin", { pick: "reject" });
      expect(toWallTime(at, "Europe/Berlin")).toBe(time);
    }
  });

  it.each([
    "Europe/Berlin",
    "America/New_York",
    "America/St_Johns",
    "America/Santiago",
    "America/Havana",
    "Africa/Casablanca",
    "Asia/Kolkata",
    "Asia/Kathmandu",
    "Australia/Lord_Howe",
    "Pacific/Apia",
    "Pacific/Chatham",
    "UTC",
  ])("round-trips half hours of 2026 in %s", (zone) => {
    const start = Date.parse("2026-01-01T00:00:00Z");
    const moments = Array.from({ length: 475 }, (_, i) => start + i * 37 * (HOUR / 2));
    // Every half hour around each change, where it goes wrong.
    let change = nextClockChange(start, zone);
    for (let n = 0; change && n < 4; n++) {
      const at = Date.parse(change.at);
      for (let i = -52; i < 52; i++) moments.push(at + i * (HOUR / 2));
      change = nextClockChange(at, zone);
    }
    const lost = moments.filter((ms) => {
      const wall = toWallTime(ms, zone);
      const iso = new Date(ms).toISOString();
      return (
        toInstant(wall, zone, { pick: "earlier" }) !== iso &&
        toInstant(wall, zone, { pick: "later" }) !== iso
      );
    });
    expect(lost).toEqual([]);
  });

  it("refuses what is no wall time, one with a zone too", () => {
    for (const wall of [
      "2026-02-30T10:00",
      "2026-12-24",
      "2026-12-24T14:30Z",
      "2026-12-24T25:00",
    ]) {
      expect(() => toInstant(wall, "UTC"), wall).toThrow(`"${wall}" is not a wall time`);
    }
  });
});

describe("toWallTime", () => {
  it("takes a text with an offset, a number and a Date", () => {
    const ms = Date.UTC(2026, 11, 24, 23, 30, 5);
    for (const instant of ["2026-12-24T18:30:05-05:00", ms, new Date(ms)]) {
      expect(toWallTime(instant, "Europe/Berlin")).toBe("2026-12-25T00:30");
      expect(toWallTime(instant, "Europe/Berlin", { seconds: true })).toBe("2026-12-25T00:30:05");
    }
  });

  it("refuses a moment without a zone, which each computer would read in its own", () => {
    for (const instant of [
      "2026-12-24T14:30",
      "2026-12-24",
      "2026-02-30T00:00Z",
      Number.NaN,
      new Date("no date"),
      // An empty field of a database, which Number() makes the start of 1970.
      null as unknown as string,
    ]) {
      expect(() => toWallTime(instant, "UTC"), String(instant)).toThrow("is not a moment");
    }
  });

  it("knows offsets with seconds, and the first and last years", () => {
    expect(toWallTime("1880-01-01T00:00:00Z", "Europe/Berlin", { seconds: true })).toBe(
      "1880-01-01T00:53:28",
    );
    for (const wall of ["0001-01-02T00:00", "0099-06-01T12:00", "9999-12-31T23:59"]) {
      expect(toWallTime(toInstant(wall, "Asia/Tokyo"), "Asia/Tokyo"), wall).toBe(wall);
    }
    expect(() => toWallTime("9999-12-31T23:00:00Z", "Asia/Tokyo")).toThrow("outside the years");
  });

  it("names an unknown zone in its error", () => {
    expect(() => toWallTime(0, "Europe/Berln")).toThrow(RangeError);
    expect(() => toWallTime(0, "Europe/Berln")).toThrow('"Europe/Berln" is not a time zone');
    expect(() => timeZoneLabel(0, "Mars/Base", "en")).toThrow('"Mars/Base" is not a time zone');
    expect(() => toWallTime(0, "")).toThrow('"" is not a time zone');
  });
});

describe("epochOf", () => {
  it("reads a moment in each of its forms", () => {
    expect(epochOf("1970-01-01T01:00:00.5+01:00")).toBe(500);
    expect(epochOf("1970-01-01T00:01z")).toBe(60_000);
    expect(epochOf(new Date(7))).toBe(7);
    expect(epochOf(-1)).toBe(-1);
  });
});

describe("timeZoneOffset and timeZoneLabel", () => {
  it("gives minutes, by the season", () => {
    expect(timeZoneOffset("2026-07-01T00:00Z", "Europe/Berlin")).toBe(120);
    expect(timeZoneOffset("2026-01-01T00:00Z", "Europe/Berlin")).toBe(60);
    expect(timeZoneOffset("2026-01-01T00:00Z", "America/St_Johns")).toBe(-210);
    expect(timeZoneOffset("2026-01-01T00:00Z", "Asia/Kathmandu")).toBe(345);
    expect(timeZoneOffset("1880-01-01T00:00Z", "Europe/Berlin")).toBeCloseTo(53.467, 2);
  });

  it("writes the zone in words", () => {
    const label = (style?: "offset" | "short" | "long" | "generic", locale = "en-US") =>
      timeZoneLabel("2026-07-01T00:00Z", "America/New_York", locale, style);
    expect(label()).toBe("GMT-4");
    expect(label("short")).toBe("EDT");
    expect(label("long")).toBe("Eastern Daylight Time");
    expect(label("generic")).toBe("Eastern Time");
    expect(label("long", "de-DE")).toMatch(/Sommerzeit/);
  });
});

describe("the list of zones", () => {
  it("has UTC once and is in order", () => {
    const zones = timeZones();
    expect(zones.filter((zone) => zone === "UTC")).toHaveLength(1);
    expect(zones).toContain("Europe/Berlin");
    expect(zones).toEqual([...zones].sort());
  });

  it("treats Asia/Calcutta and Asia/Kolkata as the same zone", () => {
    expect(isSameTimeZone("Asia/Calcutta", "Asia/Kolkata")).toBe(true);
    expect(isSameTimeZone("europe/berlin", "Europe/Berlin")).toBe(true);
    expect(isSameTimeZone("Etc/UTC", "GMT")).toBe(true);
    // The same offset all year, and still two zones.
    expect(isSameTimeZone("Europe/Berlin", "Europe/Paris")).toBe(false);
    expect(() => isSameTimeZone("UTC", "Nowhere")).toThrow('"Nowhere"');
  });

  it("asks Temporal where the engine keeps the names it was given", () => {
    const equals = vi.fn(() => true);
    vi.stubGlobal("Temporal", {
      Instant: { fromEpochMilliseconds: () => ({ toZonedDateTimeISO: () => ({ equals }) }) },
    });
    expect(isSameTimeZone("Europe/Kiev", "Europe/Paris")).toBe(true);
    expect(equals).toHaveBeenCalledTimes(1);
  });

  it("says UTC when the computer doesn't know its zone", () => {
    expect(localTimeZone()).toBe(new Intl.DateTimeFormat().resolvedOptions().timeZone);
    for (const timeZone of [undefined, "Etc/Unknown"]) {
      vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValueOnce({
        timeZone,
      } as unknown as Intl.ResolvedDateTimeFormatOptions);
      expect(localTimeZone()).toBe("UTC");
    }
  });
});

describe("dayBounds", () => {
  it("says a day lasts 23, 24 or 25 hours where it does", () => {
    expect(hoursOf("2026-03-29", "Europe/Berlin")).toBe(23);
    expect(hoursOf("2026-10-25", "Europe/Berlin")).toBe(25);
    expect(hoursOf("2026-12-24", "Europe/Berlin")).toBe(24);
    expect(hoursOf("2026-10-04", "Australia/Lord_Howe")).toBe(23.5);
  });

  it("begins with the first moment there is when midnight is skipped", () => {
    // In Santiago the clocks go from 24:00 to 01:00, in Toronto in 1919 from 23:30 to 00:30.
    const { start } = dayBounds("2026-09-06", "America/Santiago");
    expect(toWallTime(start, "America/Santiago")).toBe("2026-09-06T01:00");
    expect(toWallTime(Date.parse(start) - 1, "America/Santiago")).toBe("2026-09-05T23:59");
    const toronto = dayBounds("1919-03-31", "America/Toronto").start;
    expect(toWallTime(toronto, "America/Toronto")).toBe("1919-03-31T00:30");
  });

  it("begins with the first of two midnights", () => {
    expect(hoursOf("2026-11-01", "America/Havana")).toBe(25);
    expect(dayBounds("2026-11-01", "America/Havana").start).toBe("2026-11-01T04:00:00.000Z");
  });

  it("has nothing between the ends of a day that a zone left out", () => {
    expect(hoursOf("2011-12-30", "Pacific/Apia")).toBe(0);
    expect(hoursOf("2011-12-29", "Pacific/Apia")).toBe(24);
    expect(hoursOf("2011-12-31", "Pacific/Apia")).toBe(24);
  });
});

describe("nextClockChange", () => {
  it("finds the moment and both offsets", () => {
    const spring = nextClockChange("2026-01-01T00:00:00Z", "Europe/Berlin");
    expect(spring).toEqual({ at: "2026-03-29T01:00:00.000Z", from: 60, to: 120 });
    // From the change itself it goes on to the next one.
    expect(nextClockChange(spring?.at ?? "", "Europe/Berlin")).toEqual({
      at: "2026-10-25T01:00:00.000Z",
      from: 120,
      to: 60,
    });
    expect(nextClockChange("2026-03-29T00:59:59.999Z", "Europe/Berlin")?.at).toBe(spring?.at);
  });

  it("gives null where the clocks never change", () => {
    expect(nextClockChange("2026-01-01T00:00:00Z", "Asia/Tokyo")).toBeNull();
    expect(nextClockChange("2026-01-01T00:00:00Z", "UTC")).toBeNull();
  });
});
