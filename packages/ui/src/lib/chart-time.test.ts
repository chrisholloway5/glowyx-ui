import { afterEach, describe, expect, expectTypeOf, it } from "vitest";
import {
  formatTime,
  readTime,
  type TimeUnit,
  type TimeValue,
  timeTicks,
  timeTickTexts,
  timeUnit,
} from "./chart-time.js";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const at = (text: string) => Date.parse(text);
const iso = (ticks: readonly number[]) => ticks.map((tick) => new Date(tick).toISOString());

/** The wall clock of a zone, worked out by Intl alone, to check our own sums against. */
function wall(time: number, timeZone: string): string {
  const clock =
    clocks.get(timeZone) ??
    new Intl.DateTimeFormat("sv-SE", { timeZone, dateStyle: "short", timeStyle: "medium" });
  clocks.set(timeZone, clock);
  return clock.format(time);
}
const clocks = new Map<string, Intl.DateTimeFormat>();

describe("readTime", () => {
  it("reads a text without a time as that day in the zone", () => {
    expect(readTime("2026-03-01")).toBe(at("2026-03-01T00:00:00Z"));
    expect(readTime("2026-03-01", "Europe/Berlin")).toBe(at("2026-02-28T23:00:00Z"));
    expect(readTime("2026-07-01", "America/New_York")).toBe(at("2026-07-01T04:00:00Z"));
    expect(readTime("2026-03", "Asia/Kolkata")).toBe(at("2026-02-28T18:30:00Z"));
    expect(readTime("2026", "UTC")).toBe(at("2026-01-01T00:00:00Z"));
  });

  it("reads a time without an offset on the clock of the zone, never on the machine's", () => {
    expect(readTime("2026-07-01T09:30", "Europe/Berlin")).toBe(at("2026-07-01T07:30:00Z"));
    expect(readTime("2026-07-01 09:30:15", "UTC")).toBe(at("2026-07-01T09:30:15Z"));
  });

  it("takes an offset at its word, whatever the zone", () => {
    for (const text of ["2026-07-01T09:30:00Z", "2026-07-01T11:30:00+02:00"]) {
      expect(readTime(text, "Asia/Tokyo")).toBe(at("2026-07-01T09:30:00Z"));
    }
    // As PostgreSQL writes it.
    expect(readTime("2026-07-01 04:00:00.25-05:30")).toBe(at("2026-07-01T09:30:00.250Z"));
    expect(readTime("2026-07-01 09:30:00+00")).toBe(at("2026-07-01T09:30:00Z"));
    expect(readTime("2026-07-01T09:30:00,123456789Z")).toBe(at("2026-07-01T09:30:00.123Z"));
    expect(readTime("2026-06-30T24:00Z")).toBe(at("2026-07-01T00:00:00Z"));
  });

  it.each([
    "",
    " ",
    "tomorrow",
    "1/3/2026",
    "Mar 1, 2026",
    "2026-3-1",
    "20260301",
    "2026-02-30",
    "2025-02-29",
    "2026-13-01",
    "2026-00-10",
    "2026-01-00",
    "2026-01-01T25:00",
    "2026-01-01T24:01",
    "2026-01-01T10:60",
    "2026-01-01T10:00+24:00",
    "2026-01-01T10:00 UTC",
    "2026-01-01Z",
    "1767225600000",
    "+999999-01-01",
    "+491234",
  ])("gives null for %j, never a guess", (text) => {
    expect(readTime(text)).toBeNull();
    expect(readTime(text, "Europe/Berlin")).toBeNull();
  });

  it("passes on milliseconds and dates, and gives null for what is no time", () => {
    expect(readTime(0)).toBe(0);
    expect(readTime(-1)).toBe(-1);
    expect(readTime(new Date(5))).toBe(5);
    for (const value of [null, undefined, Number.NaN, Number.POSITIVE_INFINITY, 8.7e15]) {
      expect(readTime(value)).toBeNull();
    }
    expect(readTime(new Date("nonsense"))).toBeNull();
    // From data without types.
    expect(readTime({} as unknown as string)).toBeNull();
  });

  it("reads years before 100 and beyond 9999", () => {
    expect(readTime("0044-03-15")).toBe(at("0044-03-15T00:00:00Z"));
    expect(readTime("-000043-03-15")).toBe(at("-000043-03-15T00:00:00Z"));
    expect(readTime("+012026-01-01")).toBe(at("+012026-01-01T00:00:00Z"));
    expect(readTime("-000001-01-01", "Europe/Berlin")).not.toBeNull();
  });

  it("puts a time the clocks skip after the gap, and one that occurs twice at its first", () => {
    // Berlin goes from 02:00 to 03:00 on 29 March, and from 03:00 back to 02:00 on 25 October.
    expect(readTime("2026-03-29T02:30", "Europe/Berlin")).toBe(at("2026-03-29T01:30:00Z"));
    expect(readTime("2026-10-25T02:30", "Europe/Berlin")).toBe(at("2026-10-25T00:30:00Z"));
    // São Paulo's clocks went from midnight to 01:00, so 4 November 2018 began at 01:00.
    expect(readTime("2018-11-04", "America/Sao_Paulo")).toBe(at("2018-11-04T03:00:00Z"));
    // Havana has two midnights on 1 November 2026: the day begins at the first.
    expect(readTime("2026-11-01", "America/Havana")).toBe(at("2026-11-01T04:00:00Z"));
  });

  it("throws for a zone that doesn't exist instead of taking another", () => {
    expect(() => readTime("2026-03-01", "Europe/Atlantis")).toThrow(RangeError);
  });

  it("agrees with Intl for days in many zones and years", () => {
    const zones = ["Europe/Berlin", "America/St_Johns", "Australia/Lord_Howe", "Asia/Kathmandu"];
    for (const zone of [...zones, "Pacific/Apia", "America/Recife", "Africa/Casablanca"]) {
      for (let day = at("1995-01-01"); day < at("2030-01-01"); day += 5 * DAY + 7 * HOUR) {
        const text = new Date(day).toISOString().slice(0, 19).replace("T", " ");
        const read = readTime(text, zone) as number;
        const shown = wall(read, zone);
        // The only times that may differ are those the clocks skip.
        if (shown !== text) expect(Date.parse(`${shown}Z`) - day).toBeGreaterThan(0);
        expect(Math.abs(Date.parse(`${shown}Z`) - day)).toBeLessThanOrEqual(DAY);
      }
    }
  });
});

describe("timeTicks", () => {
  it.each([
    ["Europe/Berlin", "2026-03-27", "2026-03-31", [23, 24, 24]],
    ["Europe/Berlin", "2026-10-23", "2026-10-27", [25]],
    ["America/New_York", "2026-03-06", "2026-03-10", [23]],
    ["America/New_York", "2026-10-30", "2026-11-03", [25]],
  ])("keeps the days of %s at midnight across %s to %s", (zone, from, to, lengths) => {
    const { ticks, unit } = timeTicks(
      readTime(from, zone) as number,
      readTime(to, zone) as number,
      5,
      zone,
    );
    expect(unit).toBe("day");
    expect(ticks).toHaveLength(5);
    for (const tick of ticks) expect(wall(tick, zone)).toMatch(/ 00:00:00$/);
    const gaps = ticks.slice(1).map((tick, i) => (tick - (ticks[i] as number)) / HOUR);
    for (const length of lengths) expect(gaps).toContain(length);
  });

  it("gives an hour that occurs twice two ticks, and one that is skipped none", () => {
    const zone = "Europe/Berlin";
    const autumn = timeTicks(at("2026-10-24T23:00Z"), at("2026-10-25T03:00Z"), 5, zone);
    expect(autumn.unit).toBe("hour");
    expect(autumn.ticks.map((tick) => wall(tick, zone).slice(11, 16))).toEqual([
      "01:00",
      "02:00",
      "02:00",
      "03:00",
      "04:00",
    ]);
    const spring = timeTicks(at("2026-03-28T23:00Z"), at("2026-03-29T03:00Z"), 5, zone);
    expect(spring.ticks.map((tick) => wall(tick, zone).slice(11, 16))).toEqual([
      "00:00",
      "01:00",
      "03:00",
      "04:00",
      "05:00",
    ]);
  });

  it("keeps steps of several hours at the same hours each day across a clock change", () => {
    const zone = "America/New_York";
    const { ticks } = timeTicks(at("2026-03-07T05:00Z"), at("2026-03-09T04:00Z"), 8, zone);
    expect(ticks.map((tick) => wall(tick, zone).slice(11, 13))).toEqual(
      "00 06 12 18 00 06 12 18 00".split(" "),
    );
    // Havana's second midnight on 1 November isn't another half day.
    const havana = timeTicks(at("2026-10-31T04:00Z"), at("2026-11-03T05:00Z"), 6, "America/Havana");
    expect(havana.ticks.map((tick) => wall(tick, "America/Havana").slice(8, 13))).toEqual([
      "31 00",
      "31 12",
      "01 00",
      "01 12",
      "02 00",
      "02 12",
      "03 00",
    ]);
  });

  it("places hours on the clock of a zone that is half an hour off", () => {
    const { ticks } = timeTicks(
      at("2026-01-01T00:00Z"),
      at("2026-01-01T12:00Z"),
      4,
      "Asia/Kolkata",
    );
    expect(iso(ticks)).toEqual([
      "2026-01-01T00:30:00.000Z",
      "2026-01-01T03:30:00.000Z",
      "2026-01-01T06:30:00.000Z",
      "2026-01-01T09:30:00.000Z",
    ]);
  });

  it("leaves out the day that Samoa skipped", () => {
    const zone = "Pacific/Apia";
    const { ticks } = timeTicks(at("2011-12-28T10:00Z"), at("2012-01-01T10:00Z"), 5, zone);
    expect(ticks.map((tick) => wall(tick, zone).slice(0, 10))).toEqual([
      "2011-12-28",
      "2011-12-29",
      "2011-12-31",
      "2012-01-01",
      "2012-01-02",
    ]);
  });

  it("puts weeks on Mondays, months on their first day and quarters on the year's", () => {
    const weeks = timeTicks(at("2026-01-01"), at("2026-01-31"), 4);
    expect(weeks.unit).toBe("week");
    expect(iso(weeks.ticks).map((text) => text.slice(0, 10))).toEqual([
      "2026-01-05",
      "2026-01-12",
      "2026-01-19",
      "2026-01-26",
    ]);
    const zone = "America/New_York";
    const months = timeTicks(at("2026-01-15"), at("2026-06-15"), 5, zone);
    expect(months.unit).toBe("month");
    expect(months.ticks.map((tick) => wall(tick, zone))).toEqual(
      ["02", "03", "04", "05", "06"].map((month) => `2026-${month}-01 00:00:00`),
    );
    const quarters = timeTicks(at("2025-02-01"), at("2026-02-01"), 4);
    expect(quarters.unit).toBe("quarter");
    expect(iso(quarters.ticks).map((text) => text.slice(0, 7))).toEqual([
      "2025-04",
      "2025-07",
      "2025-10",
      "2026-01",
    ]);
  });

  it("puts years at round ones, however many there are", () => {
    const years = (from: string, to: string) => {
      const { ticks, unit } = timeTicks(readTime(from) as number, readTime(to) as number, 5);
      expect(unit).toBe("year");
      return ticks.map((tick) => new Date(tick).getUTCFullYear());
    };
    expect(years("2019-06-01", "2026-06-01")).toEqual([2020, 2021, 2022, 2023, 2024, 2025, 2026]);
    expect(years("1987", "2026")).toEqual([1990, 2000, 2010, 2020]);
    expect(years("0001", "2026")).toEqual([500, 1000, 1500, 2000]);
    expect(years("-000500", "0500")).toEqual([-400, -200, 0, 200, 400]);
  });

  it("goes no finer than it may", () => {
    const [from, to] = [at("2026-03-02"), at("2026-03-04")];
    expect(timeTicks(from, to, 6).unit).toBe("hour");
    expect(timeTicks(from, to, 6, "UTC", "day")).toEqual({
      ticks: [from, from + DAY, to],
      unit: "day",
    });
    expect(timeTicks(from, to, 6, "UTC", "month")).toEqual({ ticks: [], unit: "month" });
  });

  it("goes below a second", () => {
    const { ticks, unit } = timeTicks(1_000, 1_900, 5);
    expect(unit).toBe("millisecond");
    expect(ticks).toEqual([1_000, 1_200, 1_400, 1_600, 1_800]);
  });

  it("stays inside the ends, in order, and near the number asked for over every length", () => {
    const start = at("2024-02-29T13:47:11.123Z");
    for (const zone of ["UTC", "Europe/Berlin", "America/St_Johns"]) {
      for (let span = 5; span < 8e14; span *= 1.37) {
        for (const count of [3, 4, 6]) {
          const { ticks } = timeTicks(start, start + span, count, zone);
          const context = `${zone} ${span} ${count}: ${iso(ticks).join(" ")}`;
          expect(ticks.length, context).toBeGreaterThanOrEqual(2);
          expect(ticks.length, context).toBeLessThanOrEqual(2 * count + 1);
          expect(ticks[0], context).toBeGreaterThanOrEqual(start);
          expect(ticks[ticks.length - 1], context).toBeLessThanOrEqual(start + span);
          expect(
            [...new Set(ticks)].sort((a, b) => a - b),
            context,
          ).toEqual(ticks);
        }
      }
    }
  });

  it("takes ends the wrong way round, one moment, and what is no time", () => {
    expect(timeTicks(DAY, 0, 4)).toEqual(timeTicks(0, DAY, 4));
    expect(timeTicks(DAY, DAY, 4)).toEqual({ ticks: [DAY], unit: "day" });
    expect(timeTicks(1_500, 1_500, 4)).toEqual({ ticks: [1_500], unit: "second" });
    expect(timeTicks(Number.NaN, 5, 4)).toEqual({ ticks: [], unit: "day" });
    expect(timeTicks(0, DAY, Number.NaN).ticks.length).toBeGreaterThan(0);
    expect(timeTicks(0, DAY, 1e9).ticks.length).toBeLessThan(1_000);
    expect(timeTicks(-1e300, 1e300, 4).ticks.length).toBeGreaterThan(1);
  });
});

describe("whatever zone the machine is in", () => {
  const before = process.env.TZ;
  afterEach(() => {
    if (before === undefined) delete process.env.TZ;
    else process.env.TZ = before;
  });

  it("gives the same times, ticks and texts", () => {
    const local: number[] = [];
    const results = ["UTC", "Asia/Tokyo", "America/Los_Angeles"].map((zone) => {
      process.env.TZ = zone;
      local.push(new Date(2026, 2, 1).getTime());
      const from = readTime("2026-03-06", "America/New_York") as number;
      const to = readTime("2026-03-10T12:00", "America/New_York") as number;
      const { ticks, unit } = timeTicks(from, to, 5, "America/New_York");
      return JSON.stringify([
        from,
        to,
        ticks,
        timeTickTexts(ticks, unit, "en-US", "America/New_York"),
        formatTime(from, "minute", "en-US"),
        timeUnit([from, to], "America/New_York"),
      ]);
    });
    // The machine's zone really changed.
    expect(new Set(local).size).toBe(3);
    expect(new Set(results).size).toBe(1);
  });
});

describe("timeTickTexts", () => {
  const texts = (from: string, to: string, count: number, zone = "UTC", locale = "en-GB") => {
    const { ticks, unit } = timeTicks(
      readTime(from, zone) as number,
      readTime(to, zone) as number,
      count,
      zone,
    );
    return timeTickTexts(ticks, unit, locale, zone);
  };

  it("writes the larger unit once, where it changes", () => {
    expect(texts("2026-12-08T12:00", "2026-12-09T12:00", 4)).toEqual([
      { text: "12:00", major: "8 Dec" },
      { text: "18:00" },
      { text: "00:00", major: "9 Dec" },
      { text: "06:00" },
      { text: "12:00" },
    ]);
    expect(texts("2025-11-10", "2026-02-10", 3)).toEqual(
      [{ text: "1 Dec", major: "2025" }, { text: "1 Jan", major: "2026" }, { text: "1 Feb" }].map(
        ({ text, ...rest }) => ({ text: text.slice(2), ...rest }),
      ),
    );
    expect(texts("2026-03-02", "2026-03-04", 2)).toEqual([
      { text: "2 Mar", major: "2026" },
      { text: "3 Mar" },
      { text: "4 Mar" },
    ]);
  });

  it("changes the day at midnight of the zone, not of UTC", () => {
    const majors = texts("2026-12-08T18:00", "2026-12-09T12:00", 3, "Asia/Tokyo").map(
      ({ major }) => major,
    );
    expect(majors).toEqual(["8 Dec", "9 Dec", undefined, undefined]);
  });

  it("has nothing larger than a year, and writes years before our count as such", () => {
    expect(texts("2020", "2024", 5)).toEqual(
      ["2020", "2021", "2022", "2023", "2024"].map((text) => ({ text })),
    );
    expect(timeTickTexts([readTime("-000043-01-01") as number], "year", "en-US")).toEqual([
      { text: "44 BC" },
    ]);
  });

  it("writes parts of a second", () => {
    expect(timeTickTexts([1_250], "millisecond", "en-GB")).toEqual([
      { text: "00:00:01.250", major: "1 Jan" },
    ]);
  });

  it("names months of the calendar the ticks stand on in every language", () => {
    // Iran and Thailand have calendars of their own, whose months don't begin where these do.
    const tick = readTime("2026-03-01") as number;
    expect(timeTickTexts([tick], "month", "fa-IR")[0]?.major).toBe("۲۰۲۶");
    expect(timeTickTexts([tick], "month", "th-TH")[0]?.major).toBe("2026");
    expect(timeTickTexts([tick], "month", "de")[0]?.text).toBe("Mär");
  });

  it("gives nothing for no ticks", () => {
    expect(timeTickTexts([], "day", "en-US")).toEqual([]);
  });
});

describe("formatTime", () => {
  const time = at("2026-12-09T14:05:09.250Z");

  it("writes day, month and year with every time", () => {
    expect(formatTime(time, "day", "en-US")).toBe("Dec 9, 2026");
    expect(formatTime(time, "hour", "en-GB")).toBe("9 Dec 2026, 14:05");
    expect(formatTime(time, "minute", "en-GB", "Asia/Tokyo")).toBe("9 Dec 2026, 23:05");
    expect(formatTime(time, "second", "en-GB")).toBe("9 Dec 2026, 14:05:09");
    expect(formatTime(time, "millisecond", "en-GB")).toBe("9 Dec 2026, 14:05:09.250");
  });

  it("writes a period as the period it is", () => {
    expect(formatTime(at("2026-12-01"), "month", "en-GB")).toBe("December 2026");
    expect(formatTime(at("2026-12-01"), "year", "en-GB")).toBe("2026");
    expect(formatTime(at("2026-10-01"), "quarter", "en-GB")).toBe("October – December 2026");
    expect(formatTime(at("2026-12-28"), "week", "en-GB")).toBe("28 Dec 2026 – 3 Jan 2027");
    // The week the clocks go back still ends on its Sunday.
    const zone = "Europe/Berlin";
    expect(formatTime(readTime("2026-10-19", zone) as number, "week", "en-GB", zone)).toBe(
      "19 – 25 Oct 2026",
    );
  });

  it("adds the offset only to an hour that occurs twice", () => {
    const berlin = (text: string) => formatTime(at(text), "minute", "en-GB", "Europe/Berlin");
    expect(berlin("2026-10-25T00:30Z")).toBe("25 Oct 2026, 02:30 GMT+2");
    expect(berlin("2026-10-25T01:30Z")).toBe("25 Oct 2026, 02:30 GMT+1");
    expect(berlin("2026-10-24T23:59Z")).toBe("25 Oct 2026, 01:59");
    expect(berlin("2026-10-25T02:00Z")).toBe("25 Oct 2026, 03:00");
    expect(berlin("2026-03-29T01:00Z")).toBe("29 Mar 2026, 03:00");
  });

  it("holds no space that one browser writes and another doesn't", () => {
    for (const unit of ["minute", "week", "quarter"] as const) {
      expect(formatTime(time, unit, "en-US")).not.toMatch(/[\u2009\u202f]/);
    }
  });

  it("is empty for what is no time", () => {
    expect(formatTime(Number.NaN, "day", "en-US")).toBe("");
    expect(formatTime(1e300, "day", "en-US")).toBe("");
  });
});

describe("timeUnit", () => {
  const read = (texts: readonly string[], zone?: string) =>
    texts.map((text) => readTime(text, zone));

  it("finds how much of a time tells the rows apart", () => {
    expect(timeUnit(read(["2026-03-01", "2026-03-02", "2026-03-03"]))).toBe("day");
    expect(timeUnit(read(["2026-01-01", "2026-02-01", "2026-03-01"]))).toBe("month");
    expect(timeUnit(read(["2024-01-01", "2025-01-01", "2026-01-01"]))).toBe("year");
    expect(timeUnit(read(["2026-01-01T10:00", "2026-01-01T11:00"]))).toBe("hour");
    expect(timeUnit(read(["2026-01-01T10:00", "2026-01-01T11:30"]))).toBe("minute");
    expect(timeUnit(read(["2026-01-01T10:00", "2026-01-01T10:00:30"]))).toBe("second");
    expect(timeUnit([1_250, 2_500])).toBe("second");
    expect(timeUnit([1_250, 1_500])).toBe("millisecond");
  });

  it("asks for three rows before it calls a first day a month or a year", () => {
    expect(timeUnit(read(["2026-01-01"]))).toBe("day");
    expect(timeUnit(read(["2026-01-01", "2026-02-01", "2026-02-01"]))).toBe("day");
  });

  it("knows a day that begins later, because the clocks skip its midnight", () => {
    for (const [zone, ...days] of [
      ["Asia/Beirut", "2026-03-28", "2026-03-29", "2026-03-30"],
      ["America/Havana", "2026-03-07", "2026-03-08", "2026-03-09"],
      ["America/Sao_Paulo", "2018-11-03", "2018-11-04", "2018-11-05"],
      // Its clocks skipped 44 minutes and 30 seconds.
      ["Africa/Monrovia", "1972-01-06", "1972-01-07", "1972-01-08"],
    ] as const) {
      expect(timeUnit(read(days, zone), zone), zone).toBe("day");
    }
    // The second midnight of a day doesn't begin it.
    const midnights = read(["2026-11-01T00:00-04:00", "2026-11-01T00:00-05:00"]);
    expect(timeUnit(midnights, "America/Havana")).toBe("hour");
  });

  it("sees two rows in one second whichever comes first", () => {
    for (const start of [0, 60_000, 61_000]) {
      expect(timeUnit([start, start + 500])).toBe("millisecond");
      expect(timeUnit([start + 500, start])).toBe("millisecond");
    }
    expect(timeUnit([61_000, 61_000])).toBe("second");
    expect(timeUnit([Number.NaN, 61_000, null])).toBe("second");
  });

  it("lets formatTime write any two times apart, also where the clocks change", () => {
    const steps = [500, 1_000, 60_000, 30 * 60_000, HOUR, 6 * HOUR, DAY, 7 * DAY];
    for (const [zone, change] of [
      ["Europe/Berlin", "2026-10-25T01:00Z"],
      ["Asia/Beirut", "2026-03-28T22:00Z"],
      ["America/Havana", "2026-11-01T05:00Z"],
      ["Australia/Lord_Howe", "2026-04-04T15:00Z"],
      ["Pacific/Apia", "2011-12-30T10:00Z"],
    ] as const) {
      for (const step of steps) {
        const times = Array.from({ length: 13 }, (_, i) => at(change) + (i - 6) * step);
        const unit = timeUnit(times, zone);
        const texts = times.map((time) => formatTime(time, unit, "en-GB", zone));
        expect(new Set(texts).size, `${zone} ${step} ${texts.join(" | ")}`).toBe(times.length);
      }
    }
  });

  it("goes by the calendar of the zone and skips what is missing", () => {
    const days = read(["2026-03-28", "2026-03-29", "2026-03-30"], "Europe/Berlin");
    expect(timeUnit([null, ...days, null], "Europe/Berlin")).toBe("day");
    expect(timeUnit(days, "UTC")).toBe("hour");
    expect(timeUnit([])).toBe("day");
    expect(timeUnit([null])).toBe("day");
  });
});

describe("speed", () => {
  it("reads and writes 10,000 rows without building a formatter for each", () => {
    const zone = "America/Chicago";
    const texts = Array.from({ length: 10_000 }, (_, i) =>
      new Date(at("1999-01-01") + i * DAY).toISOString().slice(0, 10),
    );
    const built = Intl.DateTimeFormat;
    let count = 0;
    Intl.DateTimeFormat = new Proxy(built, {
      construct(target, args) {
        count++;
        return Reflect.construct(target, args);
      },
    });
    try {
      const times = texts.map((text) => readTime(text, zone) as number);
      timeUnit(times, zone);
      for (const time of times) formatTime(time, "day", "en-US", zone);
    } finally {
      Intl.DateTimeFormat = built;
    }
    // One for the zone's offsets, one for the texts.
    expect(count).toBeLessThanOrEqual(2);
  });

  it("reads 10,000 texts in a zone in a moment", () => {
    const texts = Array.from({ length: 10_000 }, (_, i) =>
      new Date(at("1999-01-01") + i * DAY).toISOString().slice(0, 10),
    );
    let best = Number.POSITIVE_INFINITY;
    for (let run = 0; run < 10; run++) {
      const start = performance.now();
      for (const text of texts) readTime(text, "America/Denver");
      best = Math.min(best, performance.now() - start);
    }
    // About 8 ms. The rest is for a busy machine.
    expect(best).toBeLessThan(80);
  });
});

describe("types", () => {
  it("refuses what is no time, no unit or no zone", () => {
    expectTypeOf<TimeValue>().toEqualTypeOf<string | number | Date>();
    expectTypeOf(readTime).returns.toEqualTypeOf<number | null>();
    const mistakes = () => {
      // @ts-expect-error a switch isn't a time
      readTime(true);
      // @ts-expect-error "days" isn't a unit
      formatTime(0, "days", "en-US");
      // @ts-expect-error a missing time has no text: ask first
      formatTime(readTime(""), "day", "en-US");
    };
    expect(mistakes).toBeTypeOf("function");
    expectTypeOf(timeTicks(0, 1, 2).unit).toEqualTypeOf<TimeUnit>();
  });
});
