import { describe, expect, it } from "vitest";
import {
  dateFieldHint,
  dateFieldNames,
  dateFieldOrder,
  type FormatDateOptions,
  formatDate,
  formatDateRange,
  formatTimeOfDay,
  hourCycleOf,
  normalizeDigits,
  parseTypedDate,
  parseTypedTime,
  weekdayNames,
} from "./date-format.js";
import { addDays } from "./date-utils.js";

const nbsp = "\u00a0";
const today = "2026-12-24";

describe("formatDate", () => {
  it("writes days, months and date-times", () => {
    const gb = { locale: "en-GB" };
    expect(formatDate(today, gb)).toBe("24 Dec 2026");
    expect(formatDate(today, { ...gb, dateStyle: "long" })).toBe("24 December 2026");
    expect(formatDate("2026-12", { ...gb, dateStyle: "long" })).toBe("December 2026");
    expect(formatDate(today, { ...gb, parts: { day: "numeric", month: "short" } })).toBe("24 Dec");
    expect(formatDate("2026-12-24T14:30", gb)).toBe("24 Dec 2026");
    expect(formatDate("2026-12-24T14:30", { ...gb, timeStyle: "short" })).toBe(
      "24 Dec 2026, 14:30",
    );
    expect(formatDate(today, { ...gb, timeStyle: "short" })).toBe("24 Dec 2026");
    expect(formatDate("0026-12-24", { ...gb, parts: { year: "numeric" } })).toBe("26");
  });

  it("sets the spaces itself, as engines differ in them", () => {
    expect(formatDate(today, { locale: "ru-RU", dateStyle: "long" })).toBe(
      `24 декабря 2026${nbsp}г.`,
    );
    for (const locale of ["en-US", "es-ES", "fr-FR", "bg-BG", "zh-TW"]) {
      const time = formatTimeOfDay("14:30", { locale, hourCycle: 12 });
      expect(time, locale).not.toMatch(/[^\S\u00a0]/);
    }
  });

  it("stays in the Gregorian calendar unless asked otherwise", () => {
    for (const locale of ["fa-IR", "th-TH", "ar-SA", "fa-IR-u-ca-persian"]) {
      const text = formatDate(today, { locale, dateStyle: "long" });
      expect(normalizeDigits(text), locale).toContain("2026");
    }
    const persian = formatDate(today, { locale: "fa-IR", calendar: "persian", dateStyle: "long" });
    expect(normalizeDigits(persian)).toContain("1405");
    expect(formatDate(today, { locale: "th-TH", calendar: "buddhist" })).toContain("2569");
  });

  it("refuses a day that doesn't exist", () => {
    expect(() => formatDate("2026-02-30")).toThrow('"2026-02-30" is not a date');
    expect(() => formatDate("2026-12-24T00:00:00Z")).toThrow(RangeError);
    expect(() => formatDate("2026-12-24T14:30T")).toThrow(RangeError);
    expect(() => formatDate("2026-12T14:30")).toThrow(RangeError);
    expect(() => formatTimeOfDay("25:00")).toThrow(/^"25:00" is not a time/);
  });
});

describe("formatTimeOfDay", () => {
  it("follows the locale's clock or the one asked for", () => {
    expect(formatTimeOfDay("14:30", { locale: "en-GB" })).toBe("14:30");
    expect(formatTimeOfDay("14:30", { locale: "en-US" })).toBe(`2:30${nbsp}PM`);
    expect(formatTimeOfDay("2026-12-24T14:30", { locale: "en-US" })).toBe(`2:30${nbsp}PM`);
    expect(formatTimeOfDay("14:30:05", { locale: "en-GB", seconds: true })).toBe("14:30:05");
    expect(formatTimeOfDay("00:05", { locale: "en-US", hourCycle: 24 })).toMatch(/^0?0:05$/);
    expect(formatTimeOfDay("00:05", { locale: "en-GB", hourCycle: 12 })).toBe(`12:05${nbsp}am`);
  });

  it("knows which clock a locale has", () => {
    for (const locale of ["en-US", "ar-EG", "ko-KR"]) expect(hourCycleOf(locale), locale).toBe(12);
    for (const locale of ["en-GB", "de-DE", "es-ES", "ja-JP"]) {
      expect(hourCycleOf(locale), locale).toBe(24);
    }
  });
});

describe("formatDateRange", () => {
  const options: FormatDateOptions = { locale: "en-GB", dateStyle: "long" };

  it("says once what both ends share", () => {
    const text = formatDateRange({ start: today, end: "2026-12-28" }, options);
    expect(text).toMatch(/^24–28 December 2026$/);
    expect(formatDateRange({ start: "2026-12-28", end: today }, options)).toBe(text);
    expect(formatDateRange({ start: today, end: today }, options)).toBe("24 December 2026");
    expect(formatDateRange({ start: "2026-10", end: "2026-12" }, options)).toBe(
      "October–December 2026",
    );
  });

  it("puts spaces around a dash between two dates", () => {
    expect(formatDateRange({ start: today, end: "2027-01-03" }, options)).toBe(
      "24 December 2026 – 3 January 2027",
    );
  });

  it("writes an open side as a dash, and nothing for nothing", () => {
    expect(formatDateRange({ start: today, end: null }, options)).toBe("24 December 2026 –");
    expect(formatDateRange({ start: null, end: today }, options)).toBe("– 24 December 2026");
    expect(formatDateRange({ start: null, end: null }, options)).toBe("");
  });
});

describe("the parts of a field", () => {
  const order = (...args: Parameters<typeof dateFieldOrder>) =>
    dateFieldOrder(...args)
      .map((token) => (token.type === "literal" ? token.text : `{${token.type}}`))
      .join("");

  it.each([
    ["en-GB", "{day}/{month}/{year}"],
    ["en-US", "{month}/{day}/{year}"],
    ["de-DE", "{day}.{month}.{year}"],
    ["hu-HU", "{year}. {month}. {day}."],
    ["ko-KR", "{year}. {month}. {day}."],
    ["ja-JP", "{year}/{month}/{day}"],
    ["ar-EG", "{day}/{month}/{year}"],
  ])("orders them for %s", (locale, expected) => {
    expect(order(locale)).toBe(expected);
  });

  it("ends where it is told to", () => {
    expect(order("en-GB", "month")).toBe("{month}/{year}");
    expect(order("en-GB", "minute")).toBe("{day}/{month}/{year}, {hour}:{minute}");
    expect(order("en-GB", "second", { timeOnly: true })).toBe("{hour}:{minute}:{second}");
    expect(order("en-GB", undefined, { timeOnly: true })).toBe("{hour}:{minute}");
    expect(order("en-GB", "day", { timeOnly: true })).toBe("");
    expect(order("en-US", "minute", { timeOnly: true })).toBe("{hour}:{minute} {dayPeriod}");
    expect(order("en-US", "minute", { timeOnly: true, hourCycle: 24 })).toBe("{hour}:{minute}");
    expect(order("ko-KR", "minute", { timeOnly: true })).toBe("{dayPeriod} {hour}:{minute}");
  });

  it("names them in the language", () => {
    expect(dateFieldNames("en")).toMatchObject({ day: "day", month: "month", year: "year" });
    expect(dateFieldNames("de")).toMatchObject({ day: "Tag", month: "Monat", hour: "Stunde" });
  });

  it("hints at them", () => {
    expect(dateFieldHint("en-US", "day")).toBe("dd");
    expect(dateFieldHint("de-AT", "day")).toBe("TT");
    expect(dateFieldHint("de-AT", "year")).toBe("JJJJ");
    expect(dateFieldHint("sw", "month")).toBe("--");
    expect(dateFieldHint("en", "minute")).toBe("--");
  });
});

describe("weekdayNames", () => {
  it("begins with the locale's first day or the one asked for", () => {
    expect(weekdayNames("en-GB")).toEqual(
      "Monday Tuesday Wednesday Thursday Friday Saturday Sunday".split(" "),
    );
    expect(weekdayNames("en-US", "short")[0]).toBe("Sun");
    expect(weekdayNames("en-US", "short", 6)[0]).toBe("Sat");
  });
});

describe("normalizeDigits", () => {
  it("reads the digits of every script", () => {
    expect(normalizeDigits("٢٤/١٢/٢٠٢٦")).toBe("24/12/2026");
    expect(normalizeDigits("۲۴ २४ ২৪ ๒๔ ２４ a24")).toBe("24 24 24 24 24 a24");
    expect(normalizeDigits("𝟐𝟒 𝟚𝟜")).toBe("24 24");
    // Each run of digits in Unicode is some scripts' 0 to 9, one after another.
    let all = "";
    for (let code = 0x80; code < 0x20000; code++) {
      const char = String.fromCodePoint(code);
      if (/\p{Nd}/u.test(char)) all += char;
    }
    expect(all.length).toBeGreaterThan(300);
    expect(normalizeDigits(all)).toBe("0123456789".repeat([...all].length / 10));
  });
});

const read = (text: string, locale = "en-GB", bias?: "future" | "past") => {
  const { value, error } = parseTypedDate(text, { locale, today, bias });
  return value ?? error;
};

describe("parseTypedDate", () => {
  it.each([
    "en-GB",
    "en-US",
    "en-CA",
    "de-DE",
    "fr-FR",
    "fr-CA",
    "es-ES",
    "it-IT",
    "pt-BR",
    "nl-NL",
    "pl-PL",
    "cs-CZ",
    "sv-SE",
    "fi-FI",
    "hu-HU",
    "lt-LT",
    "tr-TR",
    "el-GR",
    "ru-RU",
    "bg-BG",
    "uk-UA",
    "ar-EG",
    "fa-IR",
    "he-IL",
    "hi-IN",
    "th-TH",
    "vi-VN",
    "ja-JP",
    "ko-KR",
    "zh-CN",
    "zh-TW",
  ])("reads back every date it writes in %s", (locale) => {
    const wrong: string[] = [];
    for (let i = 0; i < 48; i++) {
      const date = addDays("2026-01-02", i * 8);
      for (const dateStyle of ["full", "long", "medium", "short"] as const) {
        const text = formatDate(date, { locale, dateStyle });
        const found = read(text, locale);
        if (found !== date) wrong.push(`${text}: ${found}, not ${date}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it("reads digits in the locale's order, and ISO in every locale", () => {
    expect(read("4/12/26")).toBe("2026-12-04");
    expect(read("4/12/26", "en-US")).toBe("2026-04-12");
    expect(read("4.12.2026")).toBe("2026-12-04");
    expect(read(" 4 - 12 - 2026 ")).toBe("2026-12-04");
    for (const locale of ["en-GB", "en-US", "ja-JP", "ar-EG"]) {
      expect(read("2026-12-04", locale)).toBe("2026-12-04");
    }
    expect(read("٤/١٢/٢٠٢٦", "ar-EG")).toBe("2026-12-04");
    expect(read("24/12/2026", "ja-JP")).toBe("2026-12-24");
    expect(read("24122026")).toBe("2026-12-24");
    expect(read("122426", "en-US")).toBe("2026-12-24");
    expect(read("20261224")).toBe("2026-12-24");
    expect(read("20121224")).toBe("2012-12-24");
  });

  it("lets day and month change places only when nothing else can be meant", () => {
    expect(read("13/2", "en-US")).toBe("2027-02-13");
    expect(read("13/2/2026", "en-US")).toBe("2026-02-13");
    expect(read("2/3/2026", "en-US")).toBe("2026-02-03");
    expect(read("2/3/2026")).toBe("2026-03-02");
    expect(read("2026-13-02")).toBe("impossible");
  });

  it("reads names long, short, begun, capital and without accents", () => {
    for (const text of [
      "24 December 2026",
      "24 dec 26",
      "24. DECEMBER 2026",
      "December 24, 2026",
      "Thurs 24th of Decem 2026",
      "24dec2026",
      "24-Dec-2026",
    ]) {
      expect(read(text), text).toBe(today);
    }
    expect(read("3 fevrier 2026", "fr-FR")).toBe("2026-02-03");
    expect(read("1er août 2026", "fr-FR")).toBe("2026-08-01");
    expect(read("mar. 3 mars 2026", "fr-FR")).toBe("2026-03-03");
    expect(read("mar 3 mar 2026", "it-IT")).toBe("2026-03-03");
    expect(read("3 Marz 2026", "de-DE")).toBe("2026-03-03");
    expect(read("3 KASIM 2026", "tr-TR")).toBe("2026-11-03");
    expect(read("2026年12月24日", "ja-JP")).toBe(today);
    expect(read("２４／１２／２０２６")).toBe(today);
  });

  it("puts a year of two digits from 80 years ago to 19 ahead", () => {
    expect(read("1/1/45")).toBe("2045-01-01");
    expect(read("1/1/46")).toBe("1946-01-01");
    expect(read("1/1/00")).toBe("2000-01-01");
  });

  it("takes the nearest year for a date without one, or the side asked for", () => {
    expect(read("24/12")).toBe("2026-12-24");
    expect(read("3 jan")).toBe("2027-01-03");
    expect(read("1/11")).toBe("2026-11-01");
    expect(read("1/11", "en-GB", "future")).toBe("2027-11-01");
    expect(read("3 jan", "en-GB", "past")).toBe("2026-01-03");
    expect(read("24/12", "en-GB", "past")).toBe("2026-12-24");
    expect(read("29/2")).toBe("2028-02-29");
  });

  it("says why it can't read a text", () => {
    expect(read("")).toBe("empty");
    expect(read("  \u200f ")).toBe("empty");
    for (const text of ["31/4", "31/4/2026", "31 April 2026", "30/2", "2026-02-30", "0/1/2026"]) {
      expect(read(text), text).toBe("impossible");
    }
    for (const text of ["24", "December", "December 2026", "12/2026", "24/12/202", "24/12/2"]) {
      expect(read(text), text).toBe("incomplete");
    }
    for (const text of [
      "tomorrow",
      "24 foo 2026",
      "1/2/3/4",
      "$24",
      "/",
      "24 dec jan",
      "2026-12-24T23:30:00Z",
      "24/12/20266",
    ]) {
      expect(read(text), text).toBe("unknown");
    }
  });
});

describe("parseTypedTime", () => {
  const read = (text: string, locale = "en-GB") => {
    const { value, error } = parseTypedTime(text, { locale });
    return value ?? error;
  };

  it("reads what people type", () => {
    for (const [text, value] of [
      ["930", "09:30"],
      ["0930", "09:30"],
      ["9.30", "09:30"],
      ["9:30 pm", "21:30"],
      ["9.30pm", "21:30"],
      ["9 p.m.", "21:00"],
      ["9p", "21:00"],
      ["21h30", "21:30"],
      ["21 h", "21:00"],
      ["0:05", "00:05"],
      ["14", "14:00"],
      ["12 am", "00:00"],
      ["12:30 PM", "12:30"],
      ["21:30 pm", "21:30"],
      ["21:30:05", "21:30:05"],
      ["213005", "21:30:05"],
    ] as const) {
      expect(read(text), text).toBe(value);
    }
    expect(read("21.30 Uhr", "de-DE")).toBe("21:30");
    expect(read("午後9時30分", "ja-JP")).toBe("21:30");
    // Its "a" is "at", not AM.
    expect(read("à 21h", "fr-FR")).toBe("21:00");
    expect(read("a las 21:30", "es-ES")).toBe("21:30");
    expect(read("às 21h30", "pt-BR")).toBe("21:30");
    expect(read("9a")).toBe("09:00");
    // Left behind while typing, a colon says no more than the hour.
    expect(read("9:")).toBe("09:00");
  });

  it.each([
    "en-US",
    "en-GB",
    "es-ES",
    "el-GR",
    "ar-EG",
    "hi-IN",
    "ko-KR",
    "ja-JP",
    "zh-TW",
    "hu-HU",
  ])("reads back every time it writes in %s", (locale) => {
    for (const hourCycle of [undefined, 12, 24] as const) {
      for (let hour = 0; hour < 24; hour++) {
        const time = `${String(hour).padStart(2, "0")}:05`;
        const text = formatTimeOfDay(time, { locale, hourCycle });
        expect(read(text, locale), text).toBe(time);
      }
    }
  });

  it("says when a clock to 12 was left without its half", () => {
    expect(parseTypedTime("9:30", { hourCycle: 12 })).toEqual({
      value: "09:30",
      halfMissing: true,
    });
    expect(parseTypedTime("9:30 am", { hourCycle: 12 })).toEqual({ value: "09:30" });
    expect(parseTypedTime("14:30", { hourCycle: 12 })).toEqual({ value: "14:30" });
    expect(parseTypedTime("9:30", { hourCycle: 24 })).toEqual({ value: "09:30" });
    expect(parseTypedTime("9:30", { locale: "en-US" }).value).toBe("09:30");
  });

  it("says why it can't read a text", () => {
    expect(read(" ")).toBe("empty");
    for (const text of ["pm", "9:3"]) expect(read(text), text).toBe("incomplete");
    for (const text of ["24:00", "25", "9:75", "960", "14 am"]) {
      expect(read(text), text).toBe("impossible");
    }
    for (const text of ["noonish", "9:30 am pm", "-5", "9/30", "12345", "9:30:00:00"]) {
      expect(read(text), text).toBe("unknown");
    }
  });
});
