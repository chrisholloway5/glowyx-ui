import { describe, expect, it } from "vitest";
import { type CronSchedule, describeCron, formatCron, nextCronRuns, parseCron } from "./cron.js";

function read(text: string): CronSchedule {
  const { schedule, error } = parseCron(text);
  if (!schedule) throw new Error(`${text}: ${error}`);
  return schedule;
}

const every: CronSchedule = {
  minute: null,
  hour: null,
  dayOfMonth: null,
  month: null,
  weekday: null,
};

describe("parseCron", () => {
  it("reads lists, ranges, steps and names", () => {
    expect(read("*/20 9-11,22 1,15 jan-mar MON-fri")).toEqual({
      minute: [0, 20, 40],
      hour: [9, 10, 11, 22],
      dayOfMonth: [1, 15],
      month: [1, 2, 3],
      weekday: [1, 2, 3, 4, 5],
    });
    expect(read("  5/15 * *\t* * \n").minute).toEqual([5, 20, 35, 50]);
    expect(read("10-30/10,10 * * * *").minute).toEqual([10, 20, 30]);
  });

  it("knows Sunday as 0, as 7 and by its name at either end", () => {
    for (const text of ["0", "7", "sun", "0,7"])
      expect(read(`0 0 * * ${text}`).weekday).toEqual([0]);
    expect(read("0 0 * * 5-7").weekday).toEqual([0, 5, 6]);
    expect(read("0 0 * * fri-sun").weekday).toEqual([0, 5, 6]);
    expect(read("0 0 * * sun-tue").weekday).toEqual([0, 1, 2]);
    expect(read("0 0 * * sun-sun").weekday).toEqual([0]);
  });

  it("reads the short words", () => {
    expect(formatCron(read("@Weekly"))).toBe("0 0 * * 0");
    expect(formatCron(read("@annually"))).toBe("0 0 1 1 *");
    expect(parseCron("@reboot")).toEqual({ error: "syntax", text: "@reboot" });
  });

  it("takes all numbers for a star, and any day beside a weekday for every day", () => {
    expect(read("0-59 */1 * 1-12 *")).toEqual(every);
    expect(read("* * 1-31 * 1")).toEqual(every);
  });

  it("takes a step beyond the last number for one that is never made", () => {
    const midnight = parseCron("0 0 1 1 0");
    for (const step of ["60", "1000", "9".repeat(400)]) {
      expect(parseCron(`*/${step} */${step} */${step} */${step} */${step}`)).toEqual(midnight);
    }
  });

  it("names the wrong part of a wrong text", () => {
    expect(parseCron(" ")).toEqual({ error: "empty" });
    expect(parseCron("30 9 *")).toEqual({ error: "fields", field: "month", count: 3 });
    expect(parseCron("0 30 9 * * 1")).toEqual({ error: "fields", field: undefined, count: 6 });
    expect(parseCron("0 24 * * *")).toEqual({
      error: "range",
      field: "hour",
      text: "24",
      min: 0,
      max: 23,
    });
    expect(parseCron("0 0 0 * *")).toMatchObject({ error: "range", field: "dayOfMonth" });
    expect(parseCron("0 0 * * 1-8")).toMatchObject({ error: "range", field: "weekday", text: "8" });
  });

  it.each([
    ["0 0 L * *", "dayOfMonth", "L"],
    ["0 0 15W * *", "dayOfMonth", "W"],
    ["0 0 * * wed#2", "weekday", "#"],
    ["0 0 ? * 1", "dayOfMonth", "?"],
    ["0 17-9 * * *", "hour", "17-9"],
    ["*/0 * * * *", "minute", "*/0"],
    ["0 mon * * *", "hour", "mon"],
    ["0 0 * * Monday", "weekday", "Monday"],
    ["1,,2 * * * *", "minute", "1,,2"],
    ["-5 * * * *", "minute", "-5"],
  ])("refuses %s", (text, field, wrong) => {
    expect(parseCron(text)).toEqual({ error: "syntax", field, text: wrong });
  });
});

describe("formatCron", () => {
  it.each([
    ["0,15,30,45 0-23 * * 1,2,3,4,5", "*/15 * * * 1-5"],
    ["0,30 0,12 * * *", "*/30 */12 * * *"],
    ["0 0,23 * * *", "0 0,23 * * *"],
    ["0 8,10,12,14,16 1,2 * *", "0 8-16/2 1,2 * *"],
    ["0,1,2,3,10,20,30,40 * * * *", "0-3,10-40/10 * * * *"],
    ["0 0 * jan,feb,mar,dec sat,sun", "0 0 * 1-3,12 0,6"],
    ["0 0 */2 * *", "0 0 */2 * *"],
  ])("writes %s as %s", (text, short) => {
    expect(formatCron(read(text))).toBe(short);
    expect(read(short)).toEqual(read(text));
  });

  it("writes no star with a step where some schedulers would take it for a star", () => {
    expect(formatCron(read("0 0 */10 * 1"))).toBe("0 0 1-31/10 * 1");
  });

  it("takes numbers in any order, and refuses what isn't one of the part", () => {
    expect(formatCron({ ...every, minute: [0], hour: [17, 9, 9], weekday: [7] })).toBe(
      "0 9,17 * * 0",
    );
    expect(() => formatCron({ ...every, hour: [24] })).toThrow(/hour.*24.*0 to 23/);
    expect(() => formatCron({ ...every, hour: [] })).toThrow(RangeError);
  });
});

describe("describeCron", () => {
  it.each([
    ["* * * * *", "Every minute"],
    ["*/15 * * * *", "Every 15 minutes"],
    ["*/7 * * * *", "Every 7 minutes after each full hour"],
    ["0 * * * *", "Every hour"],
    ["30 * * * *", "At 30 minutes past each hour"],
    ["5,35 * * * *", "At 5 and 35 minutes past each hour"],
    ["10-20 * * * *", "Every minute from 10 to 20 past each hour"],
    ["0 */2 * * *", "Every 2 hours"],
    ["0 */8 * * *", "At 00:00, 08:00 and 16:00, every day"],
    ["30 1-23/2 * * *", "Every 2 hours from 01:30 to 23:30"],
    ["30 9 * * 1-5", "At 09:30, Monday to Friday"],
    ["0 9,17 * * *", "At 09:00 and 17:00, every day"],
    ["0 9-17 * * 1-5", "Every hour from 09:00 to 17:00, Monday to Friday"],
    ["*/15 9-17 * * *", "Every 15 minutes from 09:00 to 17:45"],
    ["* 9 * * *", "Every minute from 09:00 to 09:59"],
    ["10-20 9 * * *", "Every minute from 09:10 to 09:20"],
    ["*/10 8-9,20 * * *", "Every 10 minutes from 08:00 to 09:50 and from 20:00 to 20:50"],
    ["0 0 * * 0", "At 00:00, every Sunday"],
    ["0 0 * * 0,6", "At 00:00, every Saturday and Sunday"],
    ["0 0 * * 5-7", "At 00:00, Friday to Sunday"],
    ["0 0 1 * *", "At 00:00, on day 1 of the month"],
    ["0 0 1,15 * *", "At 00:00, on days 1 and 15 of the month"],
    ["0 0 1-7 * *", "At 00:00, on days 1 to 7 of the month"],
    ["0 0 */2 * *", "At 00:00, every 2 days from day 1 of the month"],
    ["0 0 1 1 *", "At 00:00, on 1 January"],
    ["0 0 29 2 *", "At 00:00, on 29 February"],
    ["0 0 30 2 *", "At 00:00, on day 30 of the month, in February"],
    ["0 0 13 * 5", "At 00:00, on day 13 of the month or every Friday"],
    ["0 6 * 3-10 *", "At 06:00, every day, from March to October"],
    ["*/5 * * 1,7 1", "Every 5 minutes, every Monday, in January and July"],
  ])("says %s as %s", (text, sentence) => {
    expect(describeCron(read(text), { locale: "en-GB" })).toBe(sentence);
  });

  it("follows the locale and the clock, and takes words of one's own", () => {
    expect(describeCron(read("30 14 * * 1-5"), { locale: "en-US" })).toMatch(
      /^At 2:30\sPM, Monday to Friday$/,
    );
    expect(describeCron(read("30 14 * * *"), { locale: "en-US", hourCycle: 24 })).toMatch(/14:30/);
    const labels = {
      times: (list: string) => `Um ${list} Uhr`,
      range: (first: string, last: string) => `${first} bis ${last}`,
      everyDay: undefined,
    };
    expect(describeCron(read("0 9,17 * * 1-5"), { locale: "de", labels })).toBe(
      "Um 09:00 und 17:00 Uhr, Montag bis Freitag",
    );
    expect(describeCron(read("0 9 * * *"), { locale: "de", labels })).toBe(
      "Um 09:00 Uhr, every day",
    );
  });
});

describe("nextCronRuns", () => {
  const next = (text: string, from: string, timeZone = "UTC", count = 3) =>
    nextCronRuns(read(text), { from, timeZone, count }).map((run) => run.slice(0, 16));

  it("comes after the moment it is asked from, and not at it", () => {
    expect(next("*/15 * * * *", "2026-12-31T23:30:00Z")).toEqual([
      "2026-12-31T23:45",
      "2027-01-01T00:00",
      "2027-01-01T00:15",
    ]);
    expect(next("0 0 * * *", "2026-12-24T00:00:00Z", "UTC", 1)).toEqual(["2026-12-25T00:00"]);
    expect(nextCronRuns(every, { from: 0, timeZone: "UTC" })).toHaveLength(5);
    expect(next("* * * * *", "2026-12-24T00:00:00Z", "UTC", 0)).toEqual([]);
  });

  it("runs on the day of the month or the weekday when both are set", () => {
    // 13 November 2026 is a Friday.
    expect(next("0 0 13 * 5", "2026-11-07T00:00:00Z", "UTC", 4)).toEqual([
      "2026-11-13T00:00",
      "2026-11-20T00:00",
      "2026-11-27T00:00",
      "2026-12-04T00:00",
    ]);
    expect(next("0 0 13 * 5", "2026-12-12T00:00:00Z", "UTC", 1)).toEqual(["2026-12-13T00:00"]);
  });

  it("finds 29 February, over the year 2100 too, and nothing for 30 February", () => {
    expect(next("0 0 29 2 *", "2089-01-01T00:00:00Z")).toEqual([
      "2092-02-29T00:00",
      "2096-02-29T00:00",
      "2104-02-29T00:00",
    ]);
    expect(next("0 0 30 2 *", "2026-01-01T00:00:00Z")).toEqual([]);
    expect(next("0 0 30 2 *", "9999-01-01T00:00:00Z")).toEqual([]);
  });

  it("keeps 9:30 over a change of the clocks", () => {
    expect(next("30 9 * * *", "2026-10-23T12:00:00Z", "Europe/Berlin")).toEqual([
      "2026-10-24T07:30",
      "2026-10-25T08:30",
      "2026-10-26T08:30",
    ]);
  });

  it("comes right after an hour that is left out, once", () => {
    expect(next("30 2 * * *", "2026-03-28T12:00:00Z", "Europe/Berlin", 2)).toEqual([
      "2026-03-29T01:00",
      "2026-03-30T00:30",
    ]);
    expect(next("*/20 2,3 * * *", "2026-03-28T12:00:00Z", "Europe/Berlin", 4)).toEqual([
      "2026-03-29T01:00",
      "2026-03-29T01:20",
      "2026-03-29T01:40",
      "2026-03-30T00:00",
    ]);
  });

  it("comes once in the hour that comes twice, unless it runs every hour", () => {
    expect(next("30 2 * * *", "2026-10-24T12:00:00Z", "Europe/Berlin", 2)).toEqual([
      "2026-10-25T00:30",
      "2026-10-26T01:30",
    ]);
    expect(next("30 * * * *", "2026-10-24T23:00:00Z", "Europe/Berlin", 4)).toEqual([
      "2026-10-24T23:30",
      "2026-10-25T00:30",
      "2026-10-25T01:30",
      "2026-10-25T02:30",
    ]);
  });
});
