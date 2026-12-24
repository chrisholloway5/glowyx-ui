import { describe, expect, it } from "vitest";
import { dateFieldOrder } from "./date-format.js";
import {
  dateRules,
  dayHalves,
  halfBy,
  limitProblem,
  monthsBy,
  nextNumber,
  runsOf,
  wholeYear,
  writePart,
} from "./date-segments.js";

const now = "2026-12-24T14:37:05";
const day = dateFieldOrder("en-GB", "day");
const month = dateFieldOrder("en-GB", "month");
const minute = dateFieldOrder("en-GB", "minute");
const time = (hourCycle: 12 | 24 = 24, granularity: "hour" | "minute" | "second" = "minute") =>
  dateFieldOrder("en-GB", granularity, { timeOnly: true, hourCycle });

describe("values", () => {
  it.each([
    ["a day", day, "2026-12-24"],
    ["a month", month, "2026-12"],
    ["a date with its time", minute, "2026-12-24T14:30"],
    ["a time", time(12), "00:30"],
    ["seconds the field doesn't show", time(), "14:30:05"],
    ["the day of a month field", month, "2026-12-24"],
    ["the time of a day field", day, "2026-12-24T14:30"],
  ])("reads and writes %s", (_, tokens, value) => {
    const rules = dateRules({ tokens, locale: "en-GB" });
    expect(rules.write(rules.read(value) ?? {})).toBe(value);
  });

  it.each(["2026-02-30", "2026-12-24T00:00:00Z", "2026-12-24T", "24:00", "", "soon"])(
    "doesn't read %j",
    (value) => {
      expect(dateRules({ tokens: minute, locale: "en-GB" }).read(value)).toBeNull();
    },
  );

  it("holds an unseen day inside a shorter month", () => {
    const { write } = dateRules({ tokens: month, locale: "en-GB" });
    expect(write({ year: 2026, month: 2, day: 31 })).toBe("2026-02-28");
  });
});

describe("limits", () => {
  it("counts a day for all its hours, and a time to its second", () => {
    expect(limitProblem(minute, "2026-12-24T23:59", null, "2026-12-24")).toBeNull();
    expect(limitProblem(minute, "2026-12-25T00:00", null, "2026-12-24")).toBe("too-late");
    expect(limitProblem(time(24, "second"), "18:00:30", null, "18:00")).toBe("too-late");
    // Its seconds aren't there to see, so nobody could mend them.
    expect(limitProblem(time(), "18:00:30", null, "18:00")).toBeNull();
  });

  it.each([
    ["23:00", null],
    ["22:00", null],
    ["06:00", null],
    ["06:01", "too-early"],
    ["12:00", "too-early"],
  ])("has the night between 22:00 and 06:00: %s", (value, problem) => {
    expect(limitProblem(time(), value, "22:00", "06:00")).toBe(problem);
  });

  it("begins empty parts inside them", () => {
    const start = (min?: string, max?: string, startAt?: string) =>
      dateRules({ tokens: day, locale: "en-GB", min, max, startAt }).start("year", now);
    expect(start()).toBe(2026);
    expect(start("2028-03-01")).toBe(2028);
    expect(start(undefined, "2010-03-01")).toBe(2010);
    expect(start(undefined, undefined, "2027-01-01")).toBe(2027);
    expect(start("2028-03-01", "2040-03-01", "2030-01-01")).toBe(2030);
  });
});

it("goes round a part, and to full steps", () => {
  expect(nextNumber("month", 12, [1, 12], 1)).toBe(1);
  expect(nextNumber("day", 1, [1, 28], -1)).toBe(28);
  expect(nextNumber("day", 30, [1, 31], 1, { leap: true })).toBe(6);
  expect(nextNumber("year", 9999, [1, 9999], 1)).toBe(9999);
  expect(nextNumber("minute", 7, [0, 59], 1, { step: 15 })).toBe(15);
  expect(nextNumber("minute", 7, [0, 59], -1, { step: 15 })).toBe(0);
  expect(nextNumber("minute", 45, [0, 59], 1, { step: 15 })).toBe(0);
  expect(nextNumber("minute", 0, [0, 59], -1, { step: 15 })).toBe(45);
  expect(nextNumber("minute", 7, [0, 59], 1, { leap: true })).toBe(15);
});

it("takes a short year for the near past or future, and never after the last one allowed", () => {
  expect(wholeYear(26, now)).toBe(2026);
  expect(wholeYear(45, now)).toBe(2045);
  expect(wholeYear(46, now)).toBe(1946);
  expect(wholeYear(30, now, "2026-12-24")).toBe(1930);
});

describe("pasted texts", () => {
  const parse = (tokens: typeof day, text: string, locale = "en-GB") =>
    dateRules({ tokens, locale }).parse(text, {}, now);
  it.each(["2026-03-04", "4/3/2026", "4 March 2026", "2026-03-04T14:30", "4/3/2026, 2:30 pm"])(
    "finds the day in %j",
    (text) => {
      expect(parse(day, text)).toEqual({ year: 2026, month: 3, day: 4 });
    },
  );
  it.each(["2026-03", "03/2026", "3/26", "March 2026", "4 March 2026"])(
    "finds the month in %j",
    (text) => expect(parse(month, text)).toEqual({ year: 2026, month: 3 }),
  );
  it.each(["2026-03-04T14:30", "4/3/2026, 2:30 pm", "4 March 2026 14:30", "4 3 2026 1430"])(
    "finds both in %j",
    (text) => {
      expect(parse(minute, text)).toMatchObject({ year: 2026, month: 3, day: 4 });
      expect(parse(minute, text)).toMatchObject({ hour: 14, minute: 30 });
    },
  );
  it.each(["2026-03-04T14:30:00Z", "2026-03-04T14:30+02:00", "31/4/2026", "soon", ""])(
    "leaves %j alone",
    (text) => expect(parse(minute, text)).toBeNull(),
  );
  it.each([
    ["9.30pm", { hour: 21, minute: 30, dayPeriod: 1 }],
    ["0930", { hour: 9, minute: 30, dayPeriod: undefined }],
    ["21h30", { hour: 21, minute: 30, dayPeriod: 1 }],
  ])("finds the time in %j on a clock to 12", (text, parts) => {
    expect(parse(time(12), text)).toEqual(parts);
  });
});

it("knows months and halves of the day by their letters", () => {
  expect(monthsBy("j", "en-GB")).toEqual([1, 6, 7]);
  expect(monthsBy("dez", "de-DE")).toEqual([12]);
  expect(monthsBy("fev", "fr-FR")).toEqual([2]);
  expect(monthsBy("1", "ja-JP")).toEqual([]);
  expect([halfBy("p", "en-US"), halfBy("A", "de-DE"), halfBy("x", "en-US")]).toEqual([
    1,
    0,
    undefined,
  ]);
  const [am, pm] = dayHalves("ko-KR");
  expect([am, pm]).toEqual(["오전", "오후"]);
  expect([halfBy("오", "ko-KR"), halfBy("오저", "ko-KR"), halfBy("오후", "ko-KR")]).toEqual([
    undefined,
    0,
    1,
  ]);
  expect(halfBy(dayHalves("ar-EG")[1], "ar-EG")).toBe(1);
});

it("writes the digits of the language", () => {
  expect(writePart("day", 4, "en-GB", false)).toBe("04");
  expect(writePart("hour", 0, "en-US", true)).toBe("12");
  expect(writePart("year", 2026, "ar-EG", false)).toBe("٢٠٢٦");
});

it("lets the digits of a time run from left to right in every language", () => {
  const runs = (locale: string) =>
    runsOf(dateFieldOrder(locale, "minute", { hourCycle: 12 }), locale).map(({ dir, segments }) => [
      dir,
      segments.flatMap(({ type }) => (type === "literal" ? [] : [type])).join(" "),
    ]);
  expect(runs("en-US")).toEqual([
    ["ltr", "month day year"],
    ["ltr", "hour minute dayPeriod"],
  ]);
  expect(runs("ar-EG").filter(([, parts]) => parts)).toEqual([
    ["rtl", "day month year"],
    ["ltr", "hour minute"],
    ["rtl", "dayPeriod"],
  ]);
  expect(runs("he-IL").filter(([, parts]) => parts)).toEqual([
    ["ltr", "day month year"],
    ["ltr", "hour minute"],
    ["rtl", "dayPeriod"],
  ]);
});
