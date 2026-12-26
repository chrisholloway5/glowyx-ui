import { describe, expect, it } from "vitest";
import {
  type DateTimeRules,
  freeTimesOn,
  isDateTime,
  isSameDateTime,
  problemOf,
  timeFor,
  valueAt,
  valueNow,
  valuesAt,
  wallLimit,
  wallOf,
} from "./date-time-picker-value.js";

const rulesOf = (own: Partial<DateTimeRules> = {}): DateTimeRules => ({
  zone: undefined,
  seconds: false,
  min: undefined,
  max: undefined,
  isDateDisabled: undefined,
  isTimeDisabled: undefined,
  ...own,
});
const berlin = (own: Partial<DateTimeRules> = {}) => rulesOf({ zone: "Europe/Berlin", ...own });

/** In Berlin the clocks go from 02:00 to 03:00 on 29 March 2026, and back from 03:00 on 25 October. */
const first = "2026-10-25T00:30:00Z";
const second = "2026-10-25T01:30:00Z";

describe("what a value is", () => {
  it("is a clock's time without a zone and a moment with one, and never the other", () => {
    expect(isDateTime("2026-12-24T14:30", undefined)).toBe(true);
    expect(isDateTime("2026-12-24T14:30:00Z", undefined)).toBe(false);
    expect(isDateTime("2026-12-24", undefined)).toBe(false);
    expect(isDateTime("2026-12-24T14:30:00Z", "Europe/Berlin")).toBe(true);
    expect(isDateTime("2026-12-24T14:30:00+01:00", "Europe/Berlin")).toBe(true);
    expect(isDateTime("2026-12-24T14:30", "Europe/Berlin")).toBe(false);
  });

  it("is the same however the moment is written", () => {
    const zone = "Europe/Berlin";
    expect(isSameDateTime("2026-12-24T13:30:00Z", "2026-12-24T14:30:00+01:00", zone)).toBe(true);
    expect(isSameDateTime("2026-12-24T13:30:00Z", null, zone)).toBe(false);
    expect(isSameDateTime("2026-12-24T13:30", "2026-12-24T13:30:00", undefined)).toBe(true);
  });

  it("is read as the clocks show it", () => {
    expect(wallOf("2026-12-24T14:30:00Z", berlin())).toBe("2026-12-24T15:30");
    expect(wallOf("2026-12-24T14:30", rulesOf({ seconds: true }))).toBe("2026-12-24T14:30:00");
  });
});

describe("the days on which the clocks change", () => {
  it("has two values for an hour that comes twice, and none for the one left out", () => {
    expect(valuesAt("2026-10-25T02:30", "Europe/Berlin")).toEqual([first, second]);
    expect(valuesAt("2026-03-29T02:30", "Europe/Berlin")).toEqual([]);
    expect(valuesAt("2026-12-24T14:30", "Europe/Berlin")).toEqual(["2026-12-24T13:30:00Z"]);
  });

  it("moves a missing time on, and takes the first of two", () => {
    expect(valueAt("2026-03-29T02:30", berlin())).toEqual({
      value: "2026-03-29T01:30:00Z",
      isMoved: true,
    });
    expect(valueAt("2026-10-25T02:30", berlin())).toEqual({ value: first, isMoved: false });
  });

  it("stays in the second hour when only the minutes change", () => {
    expect(valueAt("2026-10-25T02:45", berlin(), second).value).toBe("2026-10-25T01:45:00Z");
    expect(valueAt("2026-10-25T02:45", berlin(), first).value).toBe("2026-10-25T00:45:00Z");
    // From an hour that comes once there is nothing to stay in.
    expect(valueAt("2026-10-25T02:45", berlin(), "2026-10-25T08:00:00Z").value).toBe(
      "2026-10-25T00:45:00Z",
    );
  });

  it("takes the second where the limits leave only that", () => {
    expect(valueAt("2026-10-25T02:30", berlin({ min: "2026-10-25T01:00:00Z" })).value).toBe(second);
  });

  it("offers no time that doesn't exist, and those that come twice", () => {
    const spring = freeTimesOn("2026-03-29", berlin());
    expect(["01:45", "02:00", "02:45", "03:00"].map(spring)).toEqual([true, false, false, true]);
    expect(freeTimesOn("2026-10-25", berlin())("02:30")).toBe(true);
  });
});

describe("limits", () => {
  it("compares whole date-times", () => {
    const rules = rulesOf({ min: "2026-12-24T14:30", max: "2026-12-26" });
    expect(problemOf("2026-12-24T14:15", rules)).toBe("too-early");
    expect(problemOf("2026-12-24T14:30", rules)).toBeNull();
    expect(problemOf("2026-12-25T00:00", rules)).toBeNull();
    // A day counts with all its hours.
    expect(problemOf("2026-12-26T23:59", rules)).toBeNull();
    expect(problemOf("2026-12-27T00:00", rules)).toBe("too-late");
  });

  it("compares moments with a zone, and reads a day as the zone's", () => {
    const rules = berlin({ min: "2026-12-24T14:30:00+01:00", max: "2026-12-24" });
    expect(problemOf("2026-12-24T13:29:00Z", rules)).toBe("too-early");
    expect(problemOf("2026-12-24T13:30:00Z", rules)).toBeNull();
    expect(problemOf("2026-12-24T22:59:00Z", rules)).toBeNull();
    expect(problemOf("2026-12-24T23:00:00Z", rules)).toBe("too-late");
  });

  it("writes a limit as the clocks show it, and only its day in the hour that comes twice", () => {
    expect(wallLimit(berlin({ min: "2026-12-24T13:30:00Z" }), "min")).toBe("2026-12-24T14:30");
    // 14:30:20 lets 14:31 be the first.
    expect(wallLimit(berlin({ min: "2026-12-24T13:30:20Z" }), "min")).toBe("2026-12-24T14:31");
    expect(wallLimit(berlin({ max: second }), "max")).toBe("2026-10-25");
    expect(wallLimit(rulesOf(), "min")).toBeUndefined();
  });

  it("tells the caller's function the day of a time", () => {
    const isTimeDisabled = (time: string, date: string) => date === "2026-12-24" && time >= "13:00";
    const rules = rulesOf({ isTimeDisabled });
    expect(freeTimesOn("2026-12-24", rules)("13:00")).toBe(false);
    expect(freeTimesOn("2026-12-25", rules)("13:00")).toBe(true);
    expect(problemOf("2026-12-24T13:15", rules)).toBe("unavailable");
  });

  it("leaves a minute open while one of its seconds is", () => {
    const isFree = freeTimesOn(
      "2026-12-24",
      rulesOf({ seconds: true, min: "2026-12-24T14:30:20" }),
    );
    expect(["14:29", "14:30", "14:30:10", "14:30:20"].map(isFree)).toEqual([
      false,
      true,
      false,
      true,
    ]);
  });
});

describe("the time a day begins with", () => {
  const wish = { time: null, defaultTime: undefined, now: "2026-12-24T10:07", step: 15 };

  it("is the one there is, else the next step from now today, else 09:00", () => {
    expect(timeFor("2026-12-24", rulesOf(), wish)).toBe("10:15");
    expect(timeFor("2026-12-25", rulesOf(), wish)).toBe("09:00");
    expect(timeFor("2026-12-25", rulesOf(), { ...wish, defaultTime: "12:00" })).toBe("12:00");
    expect(timeFor("2026-12-25", rulesOf(), { ...wish, time: "17:20" })).toBe("17:20");
    expect(timeFor("2026-12-25", rulesOf({ seconds: true }), wish)).toBe("09:00:00");
  });

  it("is the nearest that is free after it, else before it, else none", () => {
    const rules = rulesOf({ min: "2026-12-24T14:20", max: "2026-12-25T08:10" });
    expect(timeFor("2026-12-24", rules, wish)).toBe("14:30");
    expect(timeFor("2026-12-25", rules, wish)).toBe("08:00");
    expect(timeFor("2026-12-24", rulesOf({ isTimeDisabled: () => true }), wish)).toBeNull();
  });

  it("keeps a time the clocks leave out, which is then moved on", () => {
    expect(timeFor("2026-03-29", berlin(), { ...wish, time: "02:30" })).toBe("02:30");
  });
});

describe("now", () => {
  const now = Date.parse("2026-12-24T10:07:30Z");

  it("cuts to the step, on the clock of the zone", () => {
    expect(valueNow(now, "UTC", 15, rulesOf())).toBe("2026-12-24T10:00");
    expect(valueNow(now, "UTC", 15, berlin())).toBe("2026-12-24T10:00:00Z");
    expect(valueNow(now, "UTC", 1, rulesOf({ seconds: true }))).toBe("2026-12-24T10:07:00");
  });

  it("takes the next step where the one that has begun is too early, and none where both are out", () => {
    expect(valueNow(now, "UTC", 15, rulesOf({ min: "2026-12-24T10:07" }))).toBe("2026-12-24T10:15");
    expect(valueNow(now, "UTC", 15, rulesOf({ min: "2026-12-25" }))).toBeNull();
  });

  it("knows which of two equal hours it is", () => {
    expect(valueNow(Date.parse("2026-10-25T01:40:00Z"), "UTC", 30, berlin())).toBe(second);
  });
});
