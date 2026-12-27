import { afterEach, describe, expect, it, vi } from "vitest";
import { formatDate } from "./date-format.js";
import { type ParseLooseDateOptions, parseLooseDate } from "./loose-date.js";

// A Thursday.
const today = "2026-12-24";
const read = (text: string, options: Partial<ParseLooseDateOptions> = {}) =>
  parseLooseDate(text, { locale: "en-GB", today, ...options }).map(({ value }) => value);

// Engines differ in the comma behind the weekday.
const full = (date: string) => formatDate(date, { locale: "en-GB", dateStyle: "full" });

afterEach(() => {
  vi.unstubAllGlobals();
});

it("runs on a server, where there is no window", () => {
  for (const name of ["window", "document", "navigator"]) vi.stubGlobal(name, undefined);
  expect(parseLooseDate("tomorrow", { locale: "en-GB", today })).toEqual([
    { value: "2026-12-25", label: full("2026-12-25"), kind: "relative" },
  ]);
  expect(full("2026-12-25")).toMatch(/^Friday,? 25 December 2026$/);
});

describe("words that Intl knows", () => {
  it.each([
    ["en-GB", "tomorrow", "in 3 weeks", "2 months ago"],
    ["de-DE", "morgen", "in 3 Wochen", "vor 2 Monaten"],
    ["fr-FR", "demain", "dans 3 semaines", "il y a 2 mois"],
    ["es-ES", "mañana", "dentro de 3 semanas", "hace 2 meses"],
    ["pl-PL", "jutro", "za 3 tygodnie", "2 miesiące temu"],
    ["ja-JP", "明日", "3 週間後", "2 か月前"],
    ["ar-EG", "غدًا", "خلال ٣ أسابيع", "قبل شهرين"],
    ["he-IL", "מחר", "בעוד 3 שבועות", "לפני חודשיים"],
  ])("%s: %s, %s, %s", (locale, tomorrow, weeks, months) => {
    expect(read(tomorrow, { locale })).toEqual(["2026-12-25"]);
    expect(read(weeks, { locale })).toEqual(["2027-01-14"]);
    expect(read(months, { locale })).toEqual(["2026-10-24"]);
  });

  it("reads the day after tomorrow where the language has a word for it", () => {
    expect(read("Übermorgen", { locale: "de-DE" })).toEqual(["2026-12-26"]);
    expect(read("apres demain", { locale: "fr-FR" })).toEqual(["2026-12-26"]);
    expect(read("anteayer", { locale: "es-ES" })).toEqual(["2026-12-22"]);
  });

  it("doesn't mind capitals, accents, full stops and spaces", () => {
    for (const text of ["  TOMORROW ", "Tomorrow."]) expect(read(text)).toEqual(["2026-12-25"]);
    expect(read("in  3   wk.")).toEqual(["2027-01-14"]);
    expect(read("manana", { locale: "es-ES" })).toEqual(["2026-12-25"]);
    // Curly in Intl, straight on a keyboard.
    expect(read("aujourd'hui", { locale: "fr-FR" })).toEqual([today]);
  });

  it("takes a word that has begun, but not two letters of it", () => {
    expect(read("tom")).toEqual(["2026-12-25"]);
    expect(read("to")).toEqual([]);
    // Week, month and year, once each.
    expect(read("next")).toEqual(["2026-12-31", "2027-01-24", "2027-12-24"]);
  });

  it("gives the day in the next week and that week's first", () => {
    expect(read("next week")).toEqual(["2026-12-31", "2026-12-28"]);
    expect(read("next week", { locale: "en-US" })).toEqual(["2026-12-31", "2026-12-27"]);
    expect(read("nächsten Monat", { locale: "de-DE" })).toEqual(["2027-01-24", "2027-01-01"]);
  });
});

describe("days of the week", () => {
  it("takes the coming one, the last one or the closest", () => {
    for (const text of ["friday", "Fri", "frid", "on Friday"]) {
      expect(read(text), text).toEqual(["2026-12-25"]);
    }
    expect(read("friday", { bias: "past" })).toEqual(["2026-12-18"]);
    expect(read("friday", { bias: "nearest" })).toEqual(["2026-12-25", "2026-12-18"]);
    expect(read("tuesday", { bias: "nearest" })).toEqual(["2026-12-22", "2026-12-29"]);
    expect(read("vendredi", { locale: "fr-FR" })).toEqual(["2026-12-25"]);
  });

  it("offers today too when it is that day", () => {
    expect(read("thursday")).toEqual(["2026-12-31", today]);
    expect(read("thursday", { bias: "past" })).toEqual(["2026-12-17", today]);
    expect(read("thursday", { bias: "nearest" })).toEqual([today]);
  });

  it("gives both readings of next friday, and says so once when they are one", () => {
    expect(parseLooseDate("next friday", { locale: "en-GB", today })).toEqual([
      { value: "2027-01-01", label: full("2027-01-01"), kind: "weekday" },
      { value: "2026-12-25", label: full("2026-12-25"), kind: "weekday" },
    ]);
    // On a Sunday the coming one is in the next week, but not where weeks begin on that day.
    expect(read("next fri", { today: "2026-12-27" })).toEqual(["2027-01-01"]);
    expect(read("next fri", { today: "2026-12-27", locale: "en-US" })).toEqual([
      "2027-01-08",
      "2027-01-01",
    ]);
    expect(read("next monday")).toEqual(["2026-12-28"]);
    expect(read("last friday")).toEqual(["2026-12-18"]);
    expect(read("this monday")).toEqual(["2026-12-28", "2026-12-21"]);
    expect(read("this monday", { bias: "past" })).toEqual(["2026-12-21", "2026-12-28"]);
    expect(read("last monday")).toEqual(["2026-12-21", "2026-12-14"]);
  });
});

describe("dates", () => {
  it("takes 24/12 for the coming one, and for the last one with a bias to the past", () => {
    const later = { today: "2026-12-25" };
    expect(read("24/12")).toEqual(["2026-12-24"]);
    expect(read("24/12", later)).toEqual(["2027-12-24"]);
    expect(read("24/12", { ...later, bias: "past" })).toEqual(["2026-12-24"]);
    expect(read("24/12", { ...later, bias: "nearest" })).toEqual(["2026-12-24"]);
    expect(read("24 dec", later)).toEqual(["2027-12-24"]);
    expect(read("24. Dezember 2031", { locale: "de-DE" })).toEqual(["2031-12-24"]);
  });

  it("shows the other order too where a date could be written either way", () => {
    expect(read("2/3")).toEqual(["2027-03-02", "2027-02-03"]);
    expect(read("2/3", { locale: "en-US" })).toEqual(["2027-02-03", "2027-03-02"]);
    expect(read("2/3/2027")).toEqual(["2027-03-02", "2027-02-03"]);
    expect(read("2027-02-03")).toEqual(["2027-02-03"]);
    expect(read("2 mar")).toEqual(["2027-03-02"]);
  });
});

it.each([
  ["end of month", ["2026-12-31"]],
  ["end of the month", ["2026-12-31"]],
  ["end of next month", ["2027-01-31"]],
  ["start of month", ["2027-01-01"]],
  ["beginning of this quarter", ["2026-10-01"]],
  ["end of last year", ["2025-12-31"]],
  ["end of next quarter", ["2027-03-31"]],
  ["the day after tomorrow", ["2026-12-26"]],
  ["day before yesterday", ["2026-12-22"]],
  ["in a week", ["2026-12-31"]],
  ["two weeks ago", ["2026-12-10"]],
  ["in a fortnight", ["2027-01-07"]],
  ["three days from now", ["2026-12-27"]],
])("reads English as people write it: %s", (text, values) => {
  expect(read(text)).toEqual(values);
});

it("returns nothing for a sentence, a word or half a date", () => {
  for (const text of [
    "",
    "  ",
    "lunch with Sam tomorrow",
    "tomorrow lunch",
    "someday",
    "december",
    "24",
    "31 february",
    "in 99999 days",
    "in 3 or 4 weeks",
    // Not 15 weeks, and not 3 days ahead.
    "in 1.5 weeks",
    "in 1,5 weeks",
    "in 1 5 weeks",
    "in -3 days",
    "tomorrow at 3pm",
  ]) {
    expect(read(text), text).toEqual([]);
  }
  expect(() => read("tomorrow", { today: "24/12/2026" })).toThrow("not a date such as");
});

describe("with a time", () => {
  const at = (text: string, options: Partial<ParseLooseDateOptions> = {}) =>
    read(text, { withTime: true, ...options });

  it("reads it behind the date or before it", () => {
    for (const text of ["tomorrow at 3pm", "tomorrow, 15:00", "3 pm tomorrow", "tomorrow 15.00"]) {
      expect(at(text), text).toEqual(["2026-12-25T15:00"]);
    }
    expect(at("morgen um 15 Uhr", { locale: "de-DE" })).toEqual(["2026-12-25T15:00"]);
    expect(at("demain à 15h30", { locale: "fr-FR" })).toEqual(["2026-12-25T15:30"]);
    expect(at("24 dec 2027 9:30")).toEqual(["2027-12-24T09:30"]);
    expect(at("in 3 weeks at noon")).toEqual([]);
  });

  it("says both halves of the day when a clock to 12 leaves them open", () => {
    const us = { locale: "en-US" };
    expect(at("tomorrow at 3", us)).toEqual(["2026-12-25T15:00", "2026-12-25T03:00"]);
    expect(at("tomorrow at 9", us)).toEqual(["2026-12-25T09:00", "2026-12-25T21:00"]);
  });

  it("gives a date without one the default, and a year stays a year", () => {
    expect(at("tomorrow")).toEqual(["2026-12-25T09:00"]);
    expect(at("tomorrow", { defaultTime: "17:30" })).toEqual(["2026-12-25T17:30"]);
    expect(at("24 12 2026")).toEqual(["2026-12-24T09:00"]);
    expect(() => at("tomorrow", { defaultTime: "5pm" })).toThrow("not a time");
  });

  it("takes a time alone for today or the day beside it", () => {
    expect(at("15:00")).toEqual(["2026-12-24T15:00", "2026-12-25T15:00"]);
    expect(at("15:00", { bias: "past" })).toEqual(["2026-12-24T15:00", "2026-12-23T15:00"]);
  });

  it("reads back what the field writes", () => {
    const value = "2026-12-25T15:05";
    for (const locale of ["en-GB", "en-US", "de-DE", "fr-FR", "es-ES", "pt-BR", "pl-PL", "ja-JP"]) {
      const text = formatDate(value, { locale, dateStyle: "long", timeStyle: "short" });
      expect(at(text, { locale }), text).toEqual([value]);
    }
  });
});

it("doesn't look for a date in a whole mail, unless your own function does", () => {
  // Each place between two words can part a date from its time: thousands of them take seconds.
  const mail = `tomorrow${" ".repeat(300)}15:00`;
  expect(read(mail, { withTime: true })).toEqual([]);
  expect(read(mail, { parse: () => "2026-12-31" })).toEqual(["2026-12-31"]);
});

it("asks your own function first, and takes only dates from it", () => {
  const parse = vi.fn((text: string) =>
    text === "payday" ? "2026-12-31" : text === "tomorrow" ? "soon" : null,
  );
  expect(read("payday ", { parse })).toEqual(["2026-12-31"]);
  expect(parse).toHaveBeenCalledWith("payday", { today, locale: "en-GB" });
  expect(read("payday", { parse, withTime: true })).toEqual(["2026-12-31T09:00"]);
  expect(read("tomorrow", { parse })).toEqual(["2026-12-25"]);
});
