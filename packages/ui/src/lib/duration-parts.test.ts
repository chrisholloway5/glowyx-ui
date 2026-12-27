import { describe, expect, it } from "vitest";
import type { DurationUnit } from "./duration-format.js";
import {
  durationRules,
  isUnitLetter,
  lengthExamples,
  lengthOf,
  partsOf,
  readLength,
  type StepLengthOptions,
  shownUnits,
  stepLength,
  sumOf,
  unitName,
  unitWords,
  wholeLength,
} from "./duration-parts.js";

const hm = ["hour", "minute"] as const;
const ms = ["minute", "second"] as const;
const dhm = ["day", "hour", "minute"] as const;

describe("shownUnits", () => {
  it.each<[DurationUnit, readonly DurationUnit[]]>([
    ["second", ["hour", "minute", "second"]],
    ["minute", ["hour", "minute"]],
    ["hour", ["hour"]],
    ["day", ["day"]],
  ])("shows the hours and what is below them for a value in %ss", (unit, shown) => {
    expect(shownUnits(unit)).toEqual(shown);
    expect(shownUnits(unit, [])).toEqual(shown);
  });

  it("puts the units that were asked for in their order, each once", () => {
    expect(shownUnits("minute", ["minute", "day", "minute"])).toEqual(["day", "minute"]);
  });
});

describe("lengthOf", () => {
  it.each<[number | string | null | undefined, DurationUnit, number | null]>([
    [90, "minute", 5400],
    [0, "minute", 0],
    [1.5, "hour", 5400],
    // 1199.9999999999998 to a computer.
    [1 / 3, "hour", 1200],
    [1 / 1440, "day", 60],
    ["PT1H30M", "minute", 5400],
    ["P1DT2H", "minute", 93_600],
    // From a form that sends texts.
    ["90", "minute", 5400],
    [null, "minute", null],
    [undefined, "minute", null],
    [-5, "minute", null],
    [Number.NaN, "minute", null],
    [Number.POSITIVE_INFINITY, "minute", null],
    ["", "minute", null],
    ["soon", "minute", null],
    ["-PT5M", "minute", null],
  ])("reads %j in %ss as %j seconds", (value, unit, length) => {
    expect(lengthOf(value, unit)).toBe(length);
  });
});

describe("readLength", () => {
  it.each<[string, readonly DurationUnit[], string, number | null]>([
    ["1h 30m", hm, "en-US", 5400],
    ["90 min", hm, "en-US", 5400],
    ["90", hm, "en-US", 5400],
    ["1:30", hm, "en-US", 5400],
    ["1:30", ms, "en-US", 90],
    ["1.5h", hm, "en-US", 5400],
    ["1,5 h", hm, "de-DE", 5400],
    ["2 days", hm, "en-US", 172_800],
    ["1 Std. 30 Min.", hm, "de-DE", 5400],
    ["١ س ٣٠ د", hm, "ar-EG", 5400],
    ["0", hm, "en-US", 0],
    // To the smallest part that is shown.
    ["90 s", hm, "en-US", 120],
    ["1:04:07", hm, "en-US", 3840],
    ["", hm, "en-US", null],
    ["-30", hm, "en-US", null],
    ["a while", hm, "en-US", null],
    ["2 months", hm, "en-US", null],
  ])("reads %j as %j in %s: %j", (text, shown, locale, length) => {
    expect(readLength(text, shown, locale)).toBe(length);
  });
});

describe("parts", () => {
  it("takes a length apart and puts it together again", () => {
    expect(partsOf(93_780, dhm)).toEqual({ day: 1, hour: 2, minute: 3 });
    expect(sumOf({ day: 1, hour: 2, minute: 3 }, dhm)).toBe(93_780);
  });

  it("leaves out what is smaller than the last part", () => {
    expect(partsOf(5430, hm)).toEqual({ hour: 1, minute: 30 });
    expect(wholeLength(5430, hm)).toBe(5400);
  });

  it("counts an empty part as zero, and none as nothing", () => {
    expect(sumOf({ hour: 1 }, hm)).toBe(3600);
    expect(sumOf({ minute: 0 }, hm)).toBe(0);
    expect(sumOf({}, hm)).toBe(null);
  });
});

describe("durationRules", () => {
  const rules = durationRules(dhm, "en-US");

  it("does the sum when the focus leaves", () => {
    expect(rules.settle({ minute: 90 })).toEqual({ day: 0, hour: 1, minute: 30 });
    expect(rules.settle({ hour: 30 })).toEqual({ day: 1, hour: 6, minute: 0 });
  });

  it("gives back the very same parts when there is nothing to do", () => {
    const parts = { day: 0, hour: 1, minute: 30 };
    expect(rules.settle(parts)).toBe(parts);
    const none = {};
    expect(rules.settle(none)).toBe(none);
  });

  it("ends every part but the first where the next larger one begins", () => {
    expect(rules.limits("day", {})).toEqual([0, Number.POSITIVE_INFINITY]);
    expect(rules.limits("hour", {})).toEqual([0, 23]);
    expect(rules.limits("minute", {})).toEqual([0, 59]);
    expect(durationRules(["day", "minute"], "en-US").limits("minute", {})).toEqual([0, 1439]);
    expect(durationRules(hm, "en-US", 28_800).limits("hour", {})).toEqual([0, 8]);
  });

  it("hands the focus on after two digits, or as soon as no other fits, and never from the last part", () => {
    expect(rules.most("hour")).toBe(99);
    expect(rules.most("minute")).toBe(99_999);
    expect(durationRules(hm, "en-US", 28_800).most("hour")).toBe(8);
    expect(durationRules(["minute"], "en-US", 28_800).most("minute")).toBe(99_999);
  });

  it("says a part with its unit", () => {
    expect(rules.say("hour", { hour: 1 })).toBe("1 hour");
    expect(rules.say("minute", { minute: 90 })).toBe("90 minutes");
  });

  it("reads and writes the seconds of what is shown", () => {
    expect(rules.read("5400")).toEqual({ day: 0, hour: 1, minute: 30 });
    expect(rules.write({ minute: 90 })).toBe("5400");
    expect(rules.write({})).toBe(null);
  });

  it("reads a pasted text", () => {
    const now = "2026-12-24T12:00:00";
    expect(rules.parse("1h 30m", {}, now)).toEqual({ day: 0, hour: 1, minute: 30 });
    expect(rules.parse("tomorrow", {}, now)).toBe(null);
  });
});

describe("stepLength", () => {
  const go = (
    length: number | null,
    unit: DurationUnit,
    by: 1 | -1,
    options: Partial<StepLengthOptions> = {},
  ) =>
    stepLength(length, unit, by, {
      shown: hm,
      step: 0,
      min: 0,
      max: Number.POSITIVE_INFINITY,
      ...options,
    }) / 60;

  it("adds one in the part", () => {
    expect(go(5400, "minute", 1)).toBe(91);
    expect(go(5400, "minute", -1)).toBe(89);
    expect(go(5400, "hour", 1)).toBe(150);
    expect(go(5400, "hour", -1)).toBe(30);
  });

  it("carries over to the next larger part and back", () => {
    expect(go(59 * 60, "minute", 1)).toBe(60);
    expect(go(3600, "minute", -1)).toBe(59);
  });

  it("goes to the next full step, and leaves the minutes alone in the hours", () => {
    expect(go(70 * 60, "minute", 1, { step: 900 })).toBe(75);
    expect(go(70 * 60, "minute", -1, { step: 900 })).toBe(60);
    expect(go(75 * 60, "minute", 1, { step: 900 })).toBe(90);
    expect(go(70 * 60, "hour", 1, { step: 900 })).toBe(130);
    // A step larger than an hour is one for the hours too.
    expect(go(70 * 60, "hour", 1, { step: 7200 })).toBe(120);
  });

  it("starts from nothing at the first step, or at the least that is allowed", () => {
    expect(go(null, "minute", 1, { step: 900 })).toBe(15);
    expect(go(null, "minute", 1, { min: 1800 })).toBe(30);
    expect(go(null, "minute", -1, { min: 1800 })).toBe(30);
    expect(go(null, "minute", -1)).toBe(0);
    expect(go(null, "hour", 1)).toBe(60);
  });

  it("stays within the limits, and comes back into them", () => {
    expect(go(0, "minute", -1)).toBe(0);
    expect(go(1800, "hour", -1)).toBe(0);
    expect(go(28_800, "minute", 1, { max: 28_800 })).toBe(480);
    expect(go(36_000, "minute", 1, { max: 28_800 })).toBe(480);
    expect(go(300, "minute", 1, { min: 900 })).toBe(15);
  });

  it("goes further by Page Up and Page Down", () => {
    expect(go(70 * 60, "minute", 1, { leap: true })).toBe(75);
    expect(go(70 * 60, "minute", -1, { leap: true })).toBe(60);
    expect(go(70 * 60, "hour", 1, { leap: true })).toBe(430);
    // With steps of a quarter that would be no further than the arrow goes.
    expect(go(75 * 60, "minute", 1, { leap: true, step: 900 })).toBe(120);
  });

  it("starts from what is seen, not from the seconds behind it", () => {
    expect(go(5430, "minute", 1)).toBe(91);
    expect(go(5430, "minute", -1)).toBe(89);
  });
});

describe("the words of the units", () => {
  it.each<[string, DurationUnit, number, string, string]>([
    ["en-US", "hour", 1, "", "hr"],
    ["en-US", "day", 1, "", "day"],
    ["en-US", "day", 2, "", "days"],
    ["de-DE", "minute", 5, "", "Min."],
    ["ja-JP", "hour", 3, "", "時間"],
    // The unit comes first.
    ["sw", "hour", 1, "saa", ""],
    // "Two days" is one word, which has the number in it.
    ["ar", "day", 2, "", "أيام"],
    ["he", "hour", 2, "", "שע׳"],
    // Without a comma or a point that would be taken for a word.
    ["en-US", "hour", 1200, "", "hr"],
  ])("in %s, %s, %i: %j and %j", (locale, unit, count, before, after) => {
    expect(unitWords(unit, count, locale)).toEqual({ before, after });
  });

  it("names a part", () => {
    expect(unitName("hour", "en-US")).toBe("hours");
    expect(unitName("minute", "fr-FR")).toBe("minutes");
    expect(unitName("hour", "sw")).toBe("saa");
  });

  it("knows a unit by its letter", () => {
    expect(isUnitLetter("h", "hour", "en-US")).toBe(true);
    expect(isUnitLetter("m", "minute", "en-US")).toBe(true);
    expect(isUnitLetter("m", "hour", "en-US")).toBe(false);
    expect(isUnitLetter("j", "day", "fr-FR")).toBe(true);
    expect(isUnitLetter("x", "day", "en-US")).toBe(false);
  });

  it("gives two examples of one length", () => {
    expect(lengthExamples(hm, "en-US")).toEqual(["1h 30m", "90 min"]);
    expect(lengthExamples(ms, "en-US")).toEqual(["1m 30s", "90 sec"]);
    expect(lengthExamples(["day"], "en-US")).toEqual(["2d", "48 hr"]);
    expect(lengthExamples(["second"], "en-US")).toEqual(["2s", "2 sec"]);
  });
});
