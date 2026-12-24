import { describe, expect, it } from "vitest";
import { toInstant } from "./time-zone.js";
import {
  capacityOf,
  findOverlaps,
  formatHours,
  loadOf,
  restBefore,
  sumByDay,
  sumByWeek,
  type WorkSpan,
  workedMinutes,
} from "./work-hours.js";

const timeZone = "Europe/Berlin";

/** A span between two times on Berlin's clocks. */
const span = (start: string, end: string | null, more: Partial<WorkSpan> = {}): WorkSpan => ({
  id: start,
  personId: "mara",
  start: toInstant(start, timeZone),
  end: end && toInstant(end, timeZone),
  ...more,
});

/** Only the minutes of each day or week. */
const minutesOf = (sums: ReadonlyMap<string, { minutes: number }>) =>
  Object.fromEntries([...sums].map(([date, { minutes }]) => [date, minutes]));

describe("workedMinutes", () => {
  it("gives a night its real length, also when the clocks change in it", () => {
    expect(workedMinutes(span("2026-05-12T22:00", "2026-05-13T06:00"))).toBe(8 * 60);
    expect(workedMinutes(span("2026-03-28T22:00", "2026-03-29T06:00"))).toBe(7 * 60);
    expect(workedMinutes(span("2026-10-24T22:00", "2026-10-25T06:00"))).toBe(9 * 60);
  });

  it("takes the break off, and never gives less than 0", () => {
    const shift = (breakMinutes: number) =>
      workedMinutes(span("2026-05-12T09:00", "2026-05-12T10:00", { breakMinutes }));
    expect(shift(15)).toBe(45);
    expect(shift(90)).toBe(0);
    // A mistyped break adds no time.
    expect(shift(-30)).toBe(60);
    expect(shift(Number.NaN)).toBe(60);
    expect(workedMinutes(span("2026-05-12T10:00", "2026-05-12T09:00"))).toBe(0);
  });

  it("counts from minute to minute, as the clock shows them", () => {
    const clocked = {
      id: "a",
      start: "2026-05-12T09:00:50Z",
      end: "2026-05-12T17:00:10Z",
    };
    expect(workedMinutes(clocked)).toBe(8 * 60);
  });

  it("counts a span without an end up to now, and asks for it", () => {
    const running = span("2026-05-12T09:00", null);
    expect(workedMinutes(running, { now: toInstant("2026-05-12T11:15", timeZone) })).toBe(135);
    expect(workedMinutes(running, { now: toInstant("2026-05-12T08:00", timeZone) })).toBe(0);
    expect(() => workedMinutes(running)).toThrow(/"2026-05-12T09:00" has no end.*`now`/);
  });
});

describe("sumByDay", () => {
  it("splits a night at midnight in the zone", () => {
    const night = span("2026-05-12T22:00", "2026-05-13T06:00");
    expect(minutesOf(sumByDay([night], { timeZone }))).toEqual({
      "2026-05-12": 120,
      "2026-05-13": 360,
    });
    expect(minutesOf(sumByDay([night], { timeZone: "UTC" }))).toEqual({
      "2026-05-12": 240,
      "2026-05-13": 240,
    });
  });

  it("puts a whole night on the day it begins when asked to", () => {
    const night = span("2026-05-12T22:00", "2026-05-13T06:00", { breakMinutes: 30 });
    expect(minutesOf(sumByDay([night], { timeZone, nights: "start" }))).toEqual({
      "2026-05-12": 450,
    });
  });

  it("gives an hour more or less to the day on which the clocks change", () => {
    const long = (start: string, end: string) =>
      minutesOf(sumByDay([span(start, end)], { timeZone }));
    expect(long("2026-03-28T12:00", "2026-03-30T12:00")).toEqual({
      "2026-03-28": 720,
      "2026-03-29": 23 * 60,
      "2026-03-30": 720,
    });
    expect(long("2026-10-25T00:00", "2026-10-26T00:00")).toEqual({ "2026-10-25": 25 * 60 });
  });

  it("shares a break by the length of the parts, and loses no minute", () => {
    const night = span("2026-05-12T22:00", "2026-05-13T06:00", { breakMinutes: 45 });
    const sums = minutesOf(sumByDay([night], { timeZone }));
    expect(sums).toEqual({ "2026-05-12": 109, "2026-05-13": 326 });
    expect(109 + 326).toBe(workedMinutes(night));
  });

  it("adds up a day, has the days in order, and marks what still runs", () => {
    const sums = sumByDay(
      [
        span("2026-05-13T14:00", null),
        span("2026-05-13T08:00", "2026-05-13T12:00"),
        span("2026-05-11T08:00", "2026-05-11T12:00"),
      ],
      { timeZone, now: toInstant("2026-05-13T14:00", timeZone) },
    );
    expect([...sums]).toEqual([
      ["2026-05-11", { minutes: 240, open: false }],
      ["2026-05-13", { minutes: 240, open: true }],
    ]);
    // A clock that has just begun has its day already.
    const now = toInstant("2026-05-13T14:00", timeZone);
    expect([...sumByDay([span("2026-05-13T14:00", null)], { timeZone, now })]).toEqual([
      ["2026-05-13", { minutes: 0, open: true }],
    ]);
    expect(sumByDay([], { timeZone }).size).toBe(0);
  });

  it("comes to an end where the clocks went back over midnight", () => {
    // In St John's 00:01 became 23:01 of the day before.
    const spans = [{ id: "a", start: "2010-11-07T02:00:00Z", end: "2010-11-07T05:00:00Z" }];
    const sums = minutesOf(sumByDay(spans, { timeZone: "America/St_Johns" }));
    expect(Object.keys(sums)).toEqual(["2010-11-06", "2010-11-07"]);
    expect(Object.values(sums).reduce((sum, minutes) => sum + minutes)).toBe(180);
  });

  it("comes to an end on the last day there is", () => {
    // What databases write for "for ever".
    const spans = [{ id: "a", start: "9999-12-31T10:00:00Z", end: "9999-12-31T23:59:59Z" }];
    expect(minutesOf(sumByDay(spans, { timeZone: "UTC" }))).toEqual({ "9999-12-31": 839 });
  });
});

describe("sumByWeek", () => {
  const spans = [
    span("2026-05-10T08:00", "2026-05-10T10:00"),
    span("2026-05-17T22:00", "2026-05-18T02:00"),
  ];

  it("splits the night between two weeks, each named by its first day", () => {
    expect(minutesOf(sumByWeek(spans, { timeZone }))).toEqual({
      "2026-05-04": 120,
      "2026-05-11": 120,
      "2026-05-18": 120,
    });
  });

  it("begins the week where it is told to", () => {
    expect(minutesOf(sumByWeek(spans, { timeZone, weekStartsOn: 0 }))).toEqual({
      "2026-05-10": 120,
      "2026-05-17": 240,
    });
  });
});

describe("findOverlaps", () => {
  const ids = (spans: WorkSpan[], now?: string) =>
    findOverlaps(spans, { now }).map((pair) => pair.map(({ id }) => id));
  const early = span("2026-05-12T06:00", "2026-05-12T14:00", { id: "early" });
  const late = span("2026-05-12T14:00", "2026-05-12T22:00", { id: "late" });
  const long = span("2026-05-12T10:00", "2026-05-12T18:00", { id: "long" });

  it("leaves spans that only touch alone", () => {
    expect(ids([late, early])).toEqual([]);
  });

  it("finds each pair once, the earlier first", () => {
    expect(ids([late, long, early])).toEqual([
      ["early", "long"],
      ["long", "late"],
    ]);
  });

  it("sees a span behind a shorter one inside the first", () => {
    const short = span("2026-05-12T07:00", "2026-05-12T08:00", { id: "short" });
    expect(ids([early, short, long])).toEqual([
      ["early", "short"],
      ["early", "long"],
    ]);
  });

  it("compares nobody with others, nor shifts that nobody has", () => {
    expect(ids([early, { ...long, personId: "jon" }])).toEqual([]);
    expect(
      ids([
        { ...early, personId: null },
        { ...long, personId: null },
      ]),
    ).toEqual([]);
  });

  it("lets a running clock reach to now, not into tomorrow's shift", () => {
    const running = span("2026-05-12T05:00", null, { id: "running" });
    const now = toInstant("2026-05-12T09:00", timeZone);
    expect(ids([running, early, late], now)).toEqual([["running", "early"]]);
  });

  it("ignores a span without a length", () => {
    const empty = span("2026-05-12T08:00", "2026-05-12T08:00", { id: "empty" });
    expect(ids([early, empty])).toEqual([]);
  });
});

describe("restBefore", () => {
  const late = span("2026-05-12T14:00", "2026-05-12T22:00");
  const early = span("2026-05-13T06:00", "2026-05-13T14:00");

  it("counts from the end of the last one", () => {
    const before = span("2026-05-11T06:00", "2026-05-11T14:00");
    expect(restBefore(early, [before, early, late])).toBe(8 * 60);
  });

  it("is an hour shorter in the night the clocks go forward", () => {
    const evening = span("2026-03-28T14:00", "2026-03-28T22:00");
    expect(restBefore(span("2026-03-29T06:00", "2026-03-29T14:00"), [evening])).toBe(7 * 60);
  });

  it("is 0 where they overlap, and null when nothing came before", () => {
    expect(restBefore(span("2026-05-12T20:00", "2026-05-13T01:00"), [late])).toBe(0);
    expect(restBefore(late, [late, early])).toBeNull();
    expect(restBefore(early, [{ ...late, personId: "jon" }])).toBeNull();
    expect(restBefore({ ...early, personId: null }, [{ ...late, personId: null }])).toBeNull();
  });

  it("knows a moved shift by its id", () => {
    expect(
      restBefore({ ...late, start: toInstant("2026-05-12T18:00", timeZone) }, [late]),
    ).toBeNull();
  });
});

describe("capacityOf", () => {
  const mara = { id: "mara" };
  // Monday to Sunday.
  const week = { start: "2026-05-11", end: "2026-05-17" };

  it("counts the working days", () => {
    expect(capacityOf(mara, week, { hoursPerDay: 8 })).toBe(40 * 60);
    expect(capacityOf(mara, week, { hoursPerDay: 7.7 })).toBe(38.5 * 60);
    expect(capacityOf(mara, week, { hoursPerDay: 8, weekend: [5, 6] })).toBe(40 * 60);
    expect(capacityOf(mara, { start: "2026-05-16", end: "2026-05-17" }, { hoursPerDay: 8 })).toBe(
      0,
    );
  });

  it("takes holidays and one's own absences off, each day once", () => {
    const options = {
      hoursPerDay: 8,
      holidays: ["2026-05-14"],
      absences: [
        { personId: "mara", start: "2026-05-14", end: "2026-05-16" },
        { personId: "mara", start: "2026-05-11", end: "2026-05-11", share: 0.5 },
        { personId: "jon", start: "2026-05-11", end: "2026-05-17" },
      ],
    };
    expect(capacityOf(mara, week, options)).toBe(20 * 60);
  });

  it("goes by a person's own hours, by weekday too", () => {
    const partTime = { id: "jon", hoursPerDay: { 1: 8, 2: 4, 6: 5 } };
    expect(capacityOf(partTime, week, { hoursPerDay: 8 })).toBe(17 * 60);
  });

  it("takes an absence without an end as going on", () => {
    const absences = [{ personId: "mara", start: "2026-05-13", end: null }];
    expect(capacityOf(mara, week, { hoursPerDay: 8, absences })).toBe(16 * 60);
  });
});

describe("loadOf", () => {
  const person = { id: "mara" };
  const first = { start: "2026-05-11", end: "2026-05-17" };
  const second = { start: "2026-05-18", end: "2026-05-24" };
  const task = { start: "2026-05-14", end: "2026-05-19", estimateMinutes: 480 };

  it("skips weekends and absences", () => {
    // Thursday, Friday, Monday, Tuesday.
    expect(loadOf([task], first, { hoursPerDay: 8 })).toEqual({ minutes: 240, unknown: 0 });
    const absences = [{ personId: "mara", start: "2026-05-14", end: "2026-05-14" }];
    expect(loadOf([task], first, { person, hoursPerDay: 8, absences }).minutes).toBe(160);
    expect(loadOf([task], second, { person, hoursPerDay: 8, absences }).minutes).toBe(320);
  });

  it("gives half a day half as much", () => {
    const absences = [{ personId: "mara", start: "2026-05-11", end: "2026-05-11", share: 0.5 }];
    const tasks = [{ start: "2026-05-11", end: "2026-05-12", estimateMinutes: 90 }];
    const monday = { start: "2026-05-11", end: "2026-05-11" };
    expect(loadOf(tasks, monday, { person, hoursPerDay: 8, absences }).minutes).toBe(30);
  });

  it("loses no minute between two weeks", () => {
    const uneven = { start: "2026-05-15", end: "2026-05-19", estimateMinutes: 100 };
    const [a, b] = [first, second].map(
      (week) => loadOf([uneven], week, { hoursPerDay: 8 }).minutes,
    );
    expect([a, b]).toEqual([33, 67]);
  });

  it("counts a task without an estimate as unknown, not as 0", () => {
    const tasks = [
      task,
      { start: "2026-05-11", end: "2026-05-12" },
      { start: "2026-05-11", end: "2026-05-12", estimateMinutes: null },
      { start: "2026-06-01", end: "2026-06-02" },
    ];
    expect(loadOf(tasks, first, { hoursPerDay: 8 })).toEqual({ minutes: 240, unknown: 2 });
  });

  it("keeps the work of a task that has no working day", () => {
    const weekend = { start: "2026-05-16", end: "2026-05-17", estimateMinutes: 120 };
    expect(loadOf([weekend], first, { hoursPerDay: 8 }).minutes).toBe(120);
  });
});

describe("formatHours", () => {
  const locale = "en-US";

  it("writes a clock, decimals or words", () => {
    expect(formatHours(450, { locale })).toBe("7:30");
    expect(formatHours(450, { style: "decimal", locale })).toBe("7.5");
    expect(formatHours(450, { style: "decimal", locale: "de" })).toBe("7,5");
    expect(formatHours(450, { style: "words", locale })).toBe("7 hours 30 minutes");
    expect(formatHours(450, { style: "words", locale: "de" })).toBe("7 Stunden, 30 Minuten");
  });

  it("goes on past a day", () => {
    expect(formatHours(38 * 60 + 5, { locale })).toBe("38:05");
    expect(formatHours(38 * 60, { style: "words", locale })).toBe("38 hours");
  });

  it("rounds a sum once, at the end", () => {
    expect(formatHours(20 + 20 + 20, { style: "decimal", digits: 2, locale })).toBe("1.00");
    expect(formatHours(20, { style: "decimal", locale })).toBe("0.33");
  });

  it("writes nothing and less than nothing", () => {
    expect(formatHours(0, { locale })).toBe("0:00");
    expect(formatHours(0, { style: "words", locale })).toBe("0 minutes");
    expect(formatHours(-90, { locale })).toBe("-1:30");
    expect(formatHours(-90, { style: "decimal", locale })).toBe("-1.5");
    expect(formatHours(-90, { style: "words", locale })).toBe("-1 hour 30 minutes");
    expect(formatHours(-0.2, { style: "decimal", locale })).toBe("0");
    // Two minutes short are none in a column with one decimal.
    expect(formatHours(-2, { style: "decimal", digits: 1, locale })).toBe("0.0");
  });
});
