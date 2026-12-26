import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type DurationUnit,
  type FormatDurationOptions,
  formatDuration,
  type ParseDurationOptions,
  parseDuration,
} from "./duration-format.js";

const HM: DurationUnit[] = ["hour", "minute"];
const write = (value: number, options: FormatDurationOptions = {}) =>
  // The spaces between a number and its unit differ from one version of ICU to the next.
  formatDuration(value, { locale: "en-US", ...options }).replace(/\s/g, " ");
const read = (text: string, options: ParseDurationOptions = {}) => {
  const answer = parseDuration(text, { locale: "en-US", ...options });
  return answer.error ?? answer.value;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("formatDuration", () => {
  it("writes 5400 seconds in every style", () => {
    expect(write(5400)).toBe("1 hour 30 minutes");
    expect(write(5400, { style: "short" })).toBe("1 hr 30 min");
    expect(write(5400, { style: "narrow" })).toBe("1h 30m");
    expect(write(5400, { style: "clock" })).toBe("1:30:00");
    expect(write(5400, { style: "iso" })).toBe("PT1H30M");
  });

  it("writes zero as 0 min, and never as nothing", () => {
    expect(write(0, { unit: "minute", style: "short" })).toBe("0 min");
    expect(write(20, { units: HM, style: "short" })).toBe("0 min");
    expect(write(0)).toBe("0 seconds");
    expect(write(0, { style: "clock" })).toBe("0:00");
    expect(write(0, { style: "iso" })).toBe("PT0S");
  });

  it("leaves out empty parts in words and keeps them in the clock", () => {
    expect(write(3605)).toBe("1 hour 5 seconds");
    expect(write(3605, { style: "clock" })).toBe("1:00:05");
    expect(write(2 * 86_400 + 60)).toBe("2 days 1 minute");
  });

  it("puts what is left out into the units it has, in any order", () => {
    expect(write(90, { unit: "minute", units: ["minute"] })).toBe("90 minutes");
    expect(write(26, { unit: "hour", units: ["minute", "hour"] })).toBe("26 hours");
    expect(write(1.5, { unit: "hour" })).toBe("1 hour 30 minutes");
  });

  it("rounds down, and up for what is left", () => {
    expect(write(3599, { units: HM })).toBe("59 minutes");
    expect(write(3599, { units: HM, round: "up" })).toBe("1 hour");
    expect(write(0.4, { round: "up" })).toBe("1 second");
    // 260.99999999999994 to a computer.
    expect(write(4.35, { unit: "minute" })).toBe("4 minutes 21 seconds");
  });

  it("writes clocks for the units asked for", () => {
    const clock = (value: number, units: DurationUnit[]) => write(value, { style: "clock", units });
    expect(clock(5400, HM)).toBe("1:30");
    expect(clock(5400, ["minute", "second"])).toBe("90:00");
    expect(clock(5400, ["hour"])).toBe("1:30");
    expect(clock(100 * 3600, ["hour", "minute", "second"])).toBe("100:00:00");
    expect(clock(187_929, ["day", "hour", "minute", "second"])).toBe("2 days 04:12:09");
    expect(clock(86_400, ["day", "hour", "minute"])).toBe("1 day 00:00");
  });

  it("speaks the language, and your own words", () => {
    expect(write(5400, { locale: "de-DE" })).toBe("1 Stunde, 30 Minuten");
    expect(write(5400, { locale: "ja-JP" }).replace(/ /g, "")).toBe("1時間30分");
    expect(write(5400, { labels: { minute: (count) => `${count} mins` } })).toBe("1 hour 30 mins");
  });

  it("writes nothing for what is no length, and says so while developing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY, -1]) expect(write(value)).toBe("");
    expect(warn).toHaveBeenCalledTimes(3);
  });
});

describe("parseDuration", () => {
  it("reads what people type", () => {
    const minutes = { unit: "minute", units: HM } as const;
    for (const text of [
      "1h 30m",
      "1h30m",
      "1h30",
      "1 h 30",
      "90 min",
      "90",
      "1:30",
      "01:30",
      "1.5h",
      "1,5 h",
      "1 hour, 30 minutes",
      "1 HOUR and 30 Mins.",
      "30 min 1 h",
      "PT1H30M",
      "PT90M",
      " １：３０ ",
      "0h90",
      "5400 s",
    ]) {
      expect(read(text, minutes), text).toBe(90);
    }
    expect(read("2 days", minutes)).toBe(2880);
    expect(read(".5h", minutes)).toBe(30);
    expect(read("P1DT12H")).toBe(129_600);
    expect(read("P2W", { unit: "day" })).toBe(14);
  });

  it("reads 1.5h in English and 1,5 h in German as 90 minutes", () => {
    expect(read("1.5h", { unit: "minute" })).toBe(90);
    expect(read("1,5 h", { unit: "minute", locale: "de-DE" })).toBe(90);
    expect(read("1.5 h", { unit: "minute", locale: "de-DE" })).toBe(90);
  });

  it("takes a point or a comma for thousands where it can't be the decimal sign", () => {
    expect(read("1,500 min", { unit: "minute" })).toBe(1500);
    expect(read("1.500 min", { unit: "minute" })).toBe(1.5);
    expect(read("1.500 Min.", { unit: "minute", locale: "de-DE" })).toBe(1500);
    expect(read("1 500 min", { unit: "minute", locale: "fr-FR" })).toBe(1500);
    expect(read("1,234.5 s")).toBe(1234.5);
    expect(read("0,125 h", { unit: "second" })).toBe(450);
  });

  it("tells 1:30 apart by the units asked for", () => {
    expect(read("1:30", { units: HM })).toBe(5400);
    expect(read("1:30", { units: ["minute", "second"] })).toBe(90);
    expect(read("1:30", { units: ["hour", "minute", "second"] })).toBe(90);
    expect(read("1:30", { unit: "minute" })).toBe(90);
    expect(read("1:30:00", { units: HM })).toBe(5400);
  });

  it("says what is wrong", () => {
    expect(read("")).toBe("empty");
    expect(read("  ")).toBe("empty");
    for (const text of ["-5 min", "−1:30", "-PT5M", "-3"])
      expect(read(text), text).toBe("negative");
    for (const text of [
      "soon",
      "-",
      "1 month",
      "2 years",
      "P1M",
      "P1Y",
      "P",
      "PT",
      "1:75",
      "1h 2h",
      "1 2 min",
      "5 s 3",
      "1½ h",
      "1.2.3 h",
      "h",
      "1:30.5 h",
      "3 h 1:30",
    ]) {
      expect(read(text), text).toBe("unknown");
    }
  });

  it("doesn't join rows pasted together to one length", () => {
    for (const end of ["\n", "\r\n", "\u2028", "\u2029"])
      expect(read(`7${end}8:00`, { unit: "minute" }), JSON.stringify(end)).toBe("unknown");
  });

  it.each([":1", "."])("is quick with a long row of %s", (part) => {
    const start = performance.now();
    expect(read(`1${part.repeat(200_000)}h9`)).toBe("unknown");
    expect(performance.now() - start).toBeLessThan(1000);
  });

  it.each(
    "en-US en-GB de-DE fr-FR es-ES it-IT pt-BR nl-NL pl-PL ru-RU tr-TR da-DK sv-SE fi-FI ar-EG fa-IR he-IL hi-IN ja-JP ko-KR zh-CN th-TH sw-KE hu-HU".split(
      " ",
    ),
  )("reads back what it writes in %s", (locale) => {
    const lost: string[] = [];
    for (const seconds of [0, 1, 60, 3600, 5400, 7325, 86_400, 2 * 86_400 + 11 * 3600, 1e8]) {
      for (const style of ["long", "short", "narrow", "clock", "iso"] as const) {
        const text = formatDuration(seconds, { locale, style });
        if (parseDuration(text, { locale }).value !== seconds) lost.push(`${style}: ${text}`);
      }
      const units: DurationUnit[] = ["day", "hour", "minute", "second"];
      const text = formatDuration(seconds, { locale, style: "clock", units });
      if (parseDuration(text, { locale }).value !== seconds) lost.push(`days: ${text}`);
    }
    expect(lost).toEqual([]);
  });
});
