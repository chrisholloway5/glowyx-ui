import { describe, expect, it } from "vitest";
import {
  describeRecurrence,
  formatRecurrence,
  listOccurrences,
  parseRecurrence,
  type RecurrenceLabels,
  type RecurrenceRule,
  type RecurrenceSeries,
} from "./recurrence.js";

const rule = (text: string) => parseRecurrence(text) as RecurrenceRule;
const list = (
  start: RecurrenceSeries["start"],
  text: string,
  [from, to]: [string, string],
  more: Partial<RecurrenceSeries> = {},
) => [...listOccurrences({ start, rule: rule(text), ...more }, from, to)];

describe("listOccurrences", () => {
  it("keeps 9:00 over both changes of the clocks", () => {
    const berlin = { timeZone: "Europe/Berlin" };
    const start = "2026-03-23T08:00:00Z";
    expect(list(start, "FREQ=WEEKLY", ["2026-03-01", "2026-04-06"], berlin)).toEqual([
      "2026-03-23T08:00:00.000Z",
      "2026-03-30T07:00:00.000Z",
      "2026-04-06T07:00:00.000Z",
    ]);
    expect(list(start, "FREQ=WEEKLY", ["2026-10-19", "2026-10-26"], berlin)).toEqual([
      "2026-10-19T07:00:00.000Z",
      "2026-10-26T08:00:00.000Z",
    ]);
    // An hour that is left out in spring: it happens an hour later on that day.
    expect(
      list("2026-03-28T01:30:00Z", "FREQ=DAILY", ["2026-03-29", "2026-03-30"], berlin),
    ).toEqual(["2026-03-29T01:30:00.000Z", "2026-03-30T00:30:00.000Z"]);
  });

  it("gives back the form of the start", () => {
    const window: [string, string] = ["2026-12-24", "2026-12-25"];
    expect(list("2026-12-24", "FREQ=DAILY", window)).toEqual(["2026-12-24", "2026-12-25"]);
    expect(list("2026-12-24T09:00", "FREQ=DAILY", window)).toEqual([
      "2026-12-24T09:00",
      "2026-12-25T09:00",
    ]);
    const moments = list(Date.parse("2026-12-24T09:00:00Z"), "FREQ=DAILY", window, {
      timeZone: "UTC",
    });
    expect(moments).toEqual(["2026-12-24T09:00:00.000Z", "2026-12-25T09:00:00.000Z"]);
    expect(() => list("2026-12-24T09:00:00Z", "FREQ=DAILY", window)).toThrow(/timeZone/);
  });

  it("takes a day as an end whole, and leaves a time as the end out", () => {
    const daily = (from: string, to: string) =>
      list("2026-12-01T09:00", "FREQ=DAILY", [from, to], { timeZone: "Europe/Berlin" }).length;
    expect(daily("2026-12-10", "2026-12-12")).toBe(3);
    expect(daily("2026-12-10T09:00", "2026-12-12T09:00:00")).toBe(2);
    expect(daily("2026-12-10T08:00:00Z", "2026-12-12T08:00:01Z")).toBe(3);
    expect(daily("2026-12-10T08:00:01Z", "2026-12-12T08:00:00Z")).toBe(1);
  });

  it("loses nothing where the clocks go back over midnight", () => {
    // In St John's it was 0:01 on 25 October 1987, and a moment later 23:01 on the day before.
    const inStJohns = { timeZone: "America/St_Johns" };
    const [midnight, change, later] = [
      "1987-10-25T02:30:00.000Z",
      "1987-10-25T02:31:00.000Z",
      "1987-10-25T04:00:00.000Z",
    ];
    expect(list(midnight, "FREQ=MONTHLY", [midnight, change], inStJohns)).toEqual([midnight]);
    expect(list(midnight, "FREQ=MONTHLY", [change, later], inStJohns)).toEqual([]);
    // 23:30 for the second time, which is after midnight for the first.
    const again = "1987-10-25T03:00:00.000Z";
    expect(list(again, "FREQ=DAILY", [midnight, later], inStJohns)).toEqual([again]);
    expect(list(again, "FREQ=DAILY", [midnight, again], inStJohns)).toEqual([]);
  });

  it("skips short months for the 31st and gives the last day for -1", () => {
    const start = "2027-01-31";
    const window: [string, string] = [start, "2027-06-30"];
    expect(list(start, "FREQ=MONTHLY", window)).toEqual(["2027-01-31", "2027-03-31", "2027-05-31"]);
    expect(list(start, "FREQ=MONTHLY;BYMONTHDAY=-1", window)).toEqual([
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
      "2027-04-30",
      "2027-05-31",
      "2027-06-30",
    ]);
  });

  it("repeats 29 February in leap years only", () => {
    expect(list("2096-02-29", "FREQ=YEARLY", ["2090-01-01", "2107-01-01"])).toEqual([
      "2096-02-29",
      "2104-02-29",
    ]);
  });

  it("finds a weekday of the month, also the last", () => {
    expect(list("2026-11-26", "FREQ=YEARLY;BYMONTH=11;BYDAY=4TH", ["2027-01-01", "2028-12-31"])) //
      .toEqual(["2027-11-25", "2028-11-23"]);
    expect(list("2026-12-25", "FREQ=MONTHLY;BYDAY=-1FR", ["2027-01-01", "2027-02-28"])).toEqual([
      "2027-01-29",
      "2027-02-26",
    ]);
  });

  it("counts every second week from the start's own week", () => {
    // The standard's own example of what the first day of the week changes.
    const window: [string, string] = ["1997-08-01", "1997-12-01"];
    const text = "FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=";
    expect(list("1997-08-05", `${text}MO`, window)).toEqual([
      "1997-08-05",
      "1997-08-10",
      "1997-08-19",
      "1997-08-24",
    ]);
    expect(list("1997-08-05", `${text}SU`, window)).toEqual([
      "1997-08-05",
      "1997-08-17",
      "1997-08-19",
      "1997-08-31",
    ]);
  });

  it("counts from the start, also in a window years later", () => {
    const text = "FREQ=DAILY;COUNT=732";
    expect(list("2026-01-01", text, ["2027-12-31", "2030-01-01"])).toEqual([
      "2027-12-31",
      "2028-01-01",
      "2028-01-02",
    ]);
  });

  it("always has the start, and counts it", () => {
    // A Thursday, in a rule for Mondays.
    expect(list("2026-12-24", "FREQ=WEEKLY;BYDAY=MO;COUNT=3", ["2026-12-01", "2027-02-01"])) //
      .toEqual(["2026-12-24", "2026-12-28", "2027-01-04"]);
    expect(list("2026-12-24", "FREQ=DAILY;UNTIL=20261201", ["2026-12-01", "2027-02-01"])).toEqual([
      "2026-12-24",
    ]);
  });

  it("leaves days out without making up for them", () => {
    const except = ["2026-12-25", "2026-12-26"];
    expect(
      list("2026-12-24", "FREQ=DAILY;COUNT=4", ["2026-12-01", "2027-02-01"], { except }),
    ).toEqual(["2026-12-24", "2026-12-27"]);
  });

  it("ends, whatever the rule", () => {
    expect(list("2026-01-01", "FREQ=DAILY", ["2026-01-01", "9999-12-31"])).toHaveLength(1000);
    const some = listOccurrences(
      { start: "2026-01-01", rule: rule("FREQ=DAILY") },
      "2026-01-01",
      "9999-12-31",
      { limit: 2 },
    );
    expect([...some]).toEqual(["2026-01-01", "2026-01-02"]);
    // A day that never comes, and the end of the calendar.
    const never = "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=31";
    expect(list("2026-01-01", never, ["2026-01-02", "2400-01-01"])).toEqual([]);
    expect(list("9999-12-30", "FREQ=DAILY", ["2026-01-02", "9999-12-31"])).toHaveLength(2);
  });

  it("refuses a rule that says nothing", () => {
    const run = (wrong: Partial<RecurrenceRule>) => () => [
      ...listOccurrences(
        { start: "2026-12-24", rule: { frequency: "daily", interval: 1, ...wrong } },
        "2026-12-01",
        "2026-12-31",
      ),
    ];
    expect(run({ interval: 0 })).toThrow("interval 0");
    expect(run({ weekdays: [1] })).toThrow(/weekdays/);
    expect(run({ frequency: "yearly", monthDay: 3 })).toThrow(/no month/);
    expect(run({ until: "2026-12-30", count: 2 })).toThrow("until beside count");
  });
});

describe("the text of iCalendar", () => {
  it.each([
    "FREQ=DAILY;COUNT=10",
    "FREQ=DAILY;INTERVAL=2",
    "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH;COUNT=8;WKST=SU",
    "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE,FR;UNTIL=19971224;WKST=SU",
    "FREQ=MONTHLY;BYDAY=1FR;COUNT=10",
    "FREQ=MONTHLY;BYMONTHDAY=-1",
    "FREQ=YEARLY;BYMONTH=11;BYDAY=4TH",
    "FREQ=YEARLY;INTERVAL=4;BYMONTH=2;BYMONTHDAY=29",
  ])("%s comes back as it was", (text) => {
    expect(formatRecurrence(rule(text))).toBe(text);
    expect(rule(`RRULE:${text}`)).toEqual(rule(text));
  });

  it("reads a folded line, small letters and any order", () => {
    expect(rule("rrule:byday=mo,th;interval=2;freq=wee\r\n kly;")).toEqual({
      frequency: "weekly",
      interval: 2,
      weekdays: [1, 4],
    });
  });

  it("reads every day with weekdays as a weekly rule", () => {
    expect(rule("FREQ=DAILY;BYDAY=MO,TU,WE,TH,FR").frequency).toBe("weekly");
    expect(rule("FREQ=DAILY;INTERVAL=2;BYDAY=MO")).toHaveProperty("unsupported");
  });

  it("turns the end into a day where the event is", () => {
    const text = "FREQ=DAILY;UNTIL=20261225T045959Z";
    const newYork = { timeZone: "America/New_York" };
    const until = (options: Parameters<typeof parseRecurrence>[1]) =>
      (parseRecurrence(text, options) as RecurrenceRule).until;
    expect(until({})).toBe("2026-12-25");
    expect(until(newYork)).toBe("2026-12-24");
    const last = { frequency: "daily", interval: 1, until: "2026-12-24" } as const;
    expect(formatRecurrence(last, newYork)).toBe(text);
    // It ends at 23:59:59, and an event at 9:00 has been by then. One a minute later hasn't.
    expect(until({ ...newYork, start: "2026-12-01T09:00" })).toBe("2026-12-24");
    const early = "FREQ=DAILY;UNTIL=20261224T140000Z";
    // Without a zone both are read in UTC, and nothing is thrown at somebody's file.
    expect(parseRecurrence(early, { start: "2026-12-01T15:00:00Z" })).toMatchObject({
      until: "2026-12-23",
    });
    const at = (start: string) => parseRecurrence(early, { ...newYork, start });
    expect(at("2026-12-01T09:00")).toHaveProperty("until", "2026-12-24");
    expect(at("2026-12-01T09:01")).toHaveProperty("until", "2026-12-23");
  });

  it.each([
    ["FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1", "BYDAY=MO,TU,WE,TH,FR"],
    ["FREQ=MONTHLY;BYSETPOS=1;BYDAY=2MO", "BYSETPOS=1"],
    ["FREQ=DAILY;BYHOUR=9,10", "BYHOUR=9,10"],
    ["FREQ=HOURLY", "FREQ=HOURLY"],
    ["FREQ=MONTHLY;BYMONTHDAY=2,15", "BYMONTHDAY=2,15"],
    ["FREQ=MONTHLY;BYMONTHDAY=13;BYDAY=1FR", "FREQ=MONTHLY;BYMONTHDAY=13;BYDAY=1FR"],
    ["FREQ=DAILY;COUNT=2;UNTIL=20261224", "FREQ=DAILY;COUNT=2;UNTIL=20261224"],
    ["FREQ=DAILY;UNTIL=20260231", "UNTIL=20260231"],
    ["FREQ=DAILY;INTERVAL=0", "INTERVAL=0"],
    ["RRULE:FREQ=DAILY\nRRULE:FREQ=WEEKLY", "RRULE:FREQ=WEEKLY"],
    ["every Monday", "every Monday"],
    ["", ""],
  ])("says that %s holds something it doesn't know, and leaves the text alone", (text, part) => {
    expect(parseRecurrence(text)).toEqual({ unsupported: part, text });
  });

  it("is done at once with a long row of spaces", () => {
    const began = performance.now();
    expect(parseRecurrence(`FREQ=DAILY${" ".repeat(100_000)}x`)).toHaveProperty("unsupported");
    expect(performance.now() - began).toBeLessThan(1000);
  });
});

describe("describeRecurrence", () => {
  const say = (text: string, start?: string, locale = "en-GB") =>
    describeRecurrence(rule(text), { start, locale });

  it.each([
    ["FREQ=DAILY", "Every day"],
    ["FREQ=DAILY;INTERVAL=3;COUNT=10", "Every 3 days, 10 times"],
    ["FREQ=WEEKLY;BYDAY=FR,MO,TU,WE,TH", "Every weekday"],
    ["FREQ=WEEKLY;BYDAY=SU,SA", "Every week on Saturday and Sunday"],
    [
      "FREQ=WEEKLY;INTERVAL=2;BYDAY=TH,MO;UNTIL=20270326",
      "Every 2 weeks on Monday and Thursday until 26 March 2027",
    ],
    ["FREQ=WEEKLY", "Every week on Thursday"],
    ["FREQ=MONTHLY", "Every month on the 24th"],
    ["FREQ=MONTHLY;BYMONTHDAY=3", "Every month on the 3rd"],
    ["FREQ=MONTHLY;BYMONTHDAY=-1", "Every month on the last day"],
    ["FREQ=MONTHLY;INTERVAL=2;BYDAY=-1FR", "Every 2 months on the last Friday"],
    ["FREQ=YEARLY", "Every year on 24 December"],
    ["FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29", "Every year on 29 February"],
    ["FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1", "Every year on the last day of February"],
    ["FREQ=YEARLY;BYMONTH=11;BYDAY=4TH", "Every year on the fourth Thursday of November"],
  ])("%s", (text, sentence) => {
    expect(say(text, "2026-12-24")).toBe(sentence);
  });

  it("says less when nobody knows the start", () => {
    expect(say("FREQ=WEEKLY")).toBe("Every week");
    expect(say("FREQ=MONTHLY")).toBe("Every month");
    expect(say("FREQ=YEARLY")).toBe("Every year");
  });

  it("speaks German and Japanese with sentences for them", () => {
    const german: Partial<RecurrenceLabels> = {
      weekly: (interval, days) =>
        `${interval === 1 ? "Jede Woche" : `Alle ${interval} Wochen`} am ${days}`,
      until: (sentence, date) => `${sentence} bis ${date}`,
    };
    const weekly = rule("FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH;UNTIL=20270326");
    expect(describeRecurrence(weekly, { locale: "de", labels: german })).toBe(
      "Alle 2 Wochen am Montag und Donnerstag bis 26. März 2027",
    );
    const japanese: Partial<RecurrenceLabels> = {
      monthlyNth: (_, { week }, weekday) => `毎月${week < 0 ? "最終" : `第${week}`}${weekday}`,
      times: (sentence, count) => `${sentence}、${count}回`,
    };
    const monthly = rule("FREQ=MONTHLY;BYDAY=-1FR;COUNT=6");
    expect(describeRecurrence(monthly, { locale: "ja", labels: japanese })).toBe(
      "毎月最終金曜日、6回",
    );
  });
});
