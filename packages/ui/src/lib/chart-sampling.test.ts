import { describe, expect, expectTypeOf, it } from "vitest";
import { groupByTime, sampleLine, sampleLines } from "./chart-sampling.js";
import type { LabelKey, NumericKey } from "./chart-utils.js";

/** A small seeded generator, so the random rows are the same on every run. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const points = (values: readonly (number | null)[]) => values.map((y, x) => ({ x, y }));
const all = (count: number) => Array.from({ length: count }, (_, i) => i);
const best = (run: () => void) =>
  Math.min(
    ...Array.from({ length: 5 }, () => {
      const start = performance.now();
      run();
      return performance.now() - start;
    }),
  );

describe("sampleLine", () => {
  it("keeps every row up to max", () => {
    expect(sampleLine([], 10)).toEqual([]);
    expect(sampleLine(points([1]), 10)).toEqual([0]);
    expect(sampleLine(points([1, null, Number.NaN, 2]), 4)).toEqual([0, 1, 2, 3]);
    expect(sampleLine(points([3, 1, 2]), Number.POSITIVE_INFINITY)).toEqual([0, 1, 2]);
  });

  it("keeps the first, last, highest and lowest of every stretch, within max", () => {
    const random = seeded(1);
    for (let run = 0; run < 100; run++) {
      const count = 50 + Math.floor(random() * 3000);
      const max = 8 + Math.floor(random() * 40);
      const values = Array.from({ length: count }, () => (random() - 0.5) * 1000);
      const kept = sampleLine(points(values), max);
      expect(kept.length).toBeLessThanOrEqual(max);
      expect(kept).toEqual([...new Set(kept)].sort((a, b) => a - b));
      expect(kept[0]).toBe(0);
      expect(kept.at(-1)).toBe(count - 1);
      expect(kept).toContain(values.indexOf(Math.max(...values)));
      expect(kept).toContain(values.indexOf(Math.min(...values)));
    }
  });

  it("keeps a spike of one row among 100,000", () => {
    const values = new Array<number>(100_000).fill(5);
    values[54_321] = 6;
    expect(sampleLine(points(values), 500)).toContain(54_321);
  });

  it("keeps a gap of one row, with the rows on both sides", () => {
    const values: (number | null)[] = all(10_000).map((i) => i % 7);
    values[4_321] = null;
    values[7_000] = Number.NaN;
    const kept = sampleLine(points(values), 100);
    expect(kept.length).toBeLessThanOrEqual(100);
    for (const gap of [4_321, 7_000]) {
      expect(kept).toEqual(expect.arrayContaining([gap - 1, gap, gap + 1]));
    }
  });

  it("marks a long gap with one row, and drops the missing rows at the ends", () => {
    const values: (number | null)[] = all(1_000).map((i) =>
      i < 100 || i >= 900 || (i >= 400 && i < 600) ? null : i,
    );
    const kept = sampleLine(points(values), 50);
    expect(kept.filter((i) => values[i] === null)).toEqual([400]);
    expect(kept[0]).toBe(100);
    expect(kept.at(-1)).toBe(899);
  });

  it("keeps every gap and peak even when they alone are more than max", () => {
    const values = all(1_000).map((i) => (i % 2 === 0 ? i : null));
    const kept = sampleLine(points(values), 10);
    expect(kept.filter((i) => values[i] !== null)).toHaveLength(500);
    expect(kept).toHaveLength(999);
  });

  it("keeps nothing of rows without a value", () => {
    expect(sampleLine(points(new Array(100).fill(null)), 10)).toEqual([]);
  });

  it("thins equal values, equal places and places that run backwards", () => {
    const flat = sampleLine(points(new Array(1_000).fill(3)), 40);
    expect(flat.length).toBeLessThanOrEqual(40);
    expect(flat.length).toBeGreaterThan(10);
    const upright = all(1_000).map((i) => ({ x: 5, y: i % 100 }));
    expect(sampleLine(upright, 40)).toEqual([0, 99, 999]);
    const back = points(all(1_000).map((i) => i % 10)).map(({ x, y }) => ({ x: -x, y }));
    expect(sampleLine(back, 40).length).toBeGreaterThan(10);
    expect(sampleLine(back, 40).length).toBeLessThanOrEqual(40);
  });

  it("stays within max for places in no order", () => {
    const random = seeded(9);
    const wild = all(2_000).map(() => ({ x: random(), y: random() }));
    expect(sampleLine(wild, 100).length).toBeLessThanOrEqual(100);
  });

  it("divides by place, not by row, so a quiet stretch keeps its shape beside a busy one", () => {
    const busy = all(9_900).map((i) => ({ x: i / 1_000, y: i % 13 }));
    const quiet = all(100).map((i) => ({ x: 10 + (i * 90) / 99, y: i % 5 }));
    const kept = sampleLine([...busy, ...quiet], 200);
    expect(kept.filter((i) => i >= 9_900).length).toBeGreaterThan(60);
  });

  it("holds huge and tiny numbers, and a max that is none", () => {
    const huge = all(100).map((i) => ({ x: i * 1e306, y: i % 2 ? 1e308 : -1e308 }));
    expect(sampleLine(huge, 20).length).toBeLessThanOrEqual(20);
    const tiny = all(100).map((i) => ({ x: i * 1e-320, y: i * 5e-324 }));
    expect(sampleLine(tiny, 20)).toEqual(expect.arrayContaining([0, 99]));
    for (const max of [0, -5, 1]) expect(sampleLine(points(all(100)), max)).toEqual([0, 99]);
    expect(sampleLine(points(all(100)), Number.NaN)).toHaveLength(100);
  });

  it("takes under 10 ms for 10,000 points and under 50 ms for 100,000", () => {
    const random = seeded(2);
    const line = points(all(100_000).map(() => random()));
    expect(best(() => sampleLine(line.slice(0, 10_000), 500))).toBeLessThan(10);
    expect(best(() => sampleLine(line, 500))).toBeLessThan(50);
  });
});

describe("sampleLines", () => {
  it("keeps the peaks and gaps of every line in one list, and uses most of max", () => {
    const random = seeded(4);
    const lines = all(6).map(() => points(all(3_000).map(() => random())));
    lines.forEach((line, i) => {
      line[500 * i + 7] = { x: 500 * i + 7, y: 2 };
    });
    lines[2]?.splice(2_000, 1, { x: 2_000, y: null });
    const kept = sampleLines(lines, 300);
    expect(kept).toEqual([...new Set(kept)].sort((a, b) => a - b));
    expect(kept.length).toBeLessThanOrEqual(300);
    expect(kept.length).toBeGreaterThan(200);
    expect(kept).toEqual(
      expect.arrayContaining([0, 7, 507, 1_007, 1_507, 1_999, 2_000, 2_001, 2_007, 2_507, 2_999]),
    );
  });

  it("does as sampleLine for one line, and takes none and a max that is none", () => {
    const line = points(all(1_000).map((i) => i % 17));
    expect(sampleLines([line], 60)).toEqual(sampleLine(line, 60));
    expect(sampleLines([], 60)).toEqual([]);
    for (const max of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(sampleLines([line], max)).toEqual(sampleLine(line, max));
    }
  });
});

describe("groupByTime", () => {
  const orders = [
    { at: "2026-01-05", total: 10, stock: 7, note: "a" },
    { at: "2026-01-20", total: 20, stock: null, note: "b" },
    { at: "2026-03-01", total: 5, stock: 3, note: "c" },
  ];

  it("makes a row for each period, also for one without rows", () => {
    expect(
      groupByTime(orders, { index: "at", unit: "month", values: { total: "sum", stock: "last" } }),
    ).toEqual([
      { at: "2026-01-01", total: 30, stock: 7 },
      { at: "2026-02-01", total: null, stock: null },
      { at: "2026-03-01", total: 5, stock: 3 },
    ]);
  });

  it("writes 0 into the empty periods of a sum when told to, and never into a mean", () => {
    const rows = groupByTime(orders, {
      index: "at",
      unit: "month",
      values: { total: "sum", stock: "mean" },
      fill: "zero",
    });
    expect(rows[1]).toEqual({ at: "2026-02-01", total: 0, stock: null });
  });

  it("counts the values of each period", () => {
    const rows = groupByTime(orders, {
      index: "at",
      unit: "month",
      values: { total: "count", stock: "count" },
      fill: "zero",
    });
    expect(rows.map(({ total, stock }) => [total, stock])).toEqual([
      [2, 1],
      [0, 0],
      [1, 1],
    ]);
    const [, empty] = groupByTime(orders, {
      index: "at",
      unit: "month",
      values: { total: "count" },
    });
    expect(empty?.total).toBeNull();
  });

  it("leaves a sum missing where there are rows but no values: that isn't zero", () => {
    const rows = [
      { at: "2026-01-01", total: null },
      { at: "2026-01-02", total: Number.NaN },
      { at: "2026-01-03", total: 1 },
    ];
    expect(
      groupByTime(rows, { index: "at", unit: "day", values: { total: "sum" }, fill: "zero" }).map(
        (row) => row.total,
      ),
    ).toEqual([null, null, 1]);
  });

  it("combines in every way, by time and not by the order of the rows", () => {
    const rows = [
      { at: "2026-01-01T12:00Z", v: 4 },
      { at: "2026-01-01T09:00Z", v: 9 },
      { at: "2026-01-01T18:00Z", v: 1 },
      { at: "2026-01-01T15:00Z", v: 2 },
      { at: "2026-01-01T20:00Z", v: null },
    ];
    const by = (v: "sum" | "mean" | "median" | "min" | "max" | "first" | "last") =>
      groupByTime(rows, { index: "at", unit: "day", values: { v } })[0]?.v;
    expect([by("sum"), by("mean"), by("median"), by("min"), by("max")]).toEqual([16, 4, 3, 1, 9]);
    expect([by("first"), by("last")]).toEqual([9, 1]);
  });

  it("changes nothing it was given", () => {
    const rows = Object.freeze([...orders].reverse().map((row) => Object.freeze(row)));
    expect(groupByTime(rows, { index: "at", unit: "year", values: { total: "max" } })).toEqual([
      { at: "2026-01-01", total: 20 },
    ]);
  });

  it("gives nothing for nothing, and leaves out rows without a readable time", () => {
    const options = { index: "at", unit: "day", values: { v: "sum" } } as const;
    expect(groupByTime([] as { at: string; v: number }[], options)).toEqual([]);
    const rows = [
      { at: "2026-02-30", v: 1 },
      { at: "yesterday", v: 1 },
      { at: "3/1/2026", v: 1 },
      { at: "2026-03-01T25:00", v: 1 },
      { at: null, v: 1 },
      { at: Number.NaN, v: 1 },
      { at: new Date("nonsense"), v: 1 },
      { at: 9e15, v: 1 },
      { at: "2026-03-01", v: 2 },
    ];
    expect(groupByTime(rows, options)).toEqual([{ at: "2026-03-01", v: 2 }]);
  });

  it("reads a text without a time, or without an offset, in the zone named", () => {
    const rows = [
      { at: "2026-03-01", v: 1 },
      { at: "2026-03-01T23:30", v: 1 },
      { at: "2026-03-01 23:30:00.5", v: 1 },
      { at: "2026-03-01T23:30:00+01:00", v: 1 },
    ];
    for (const [timeZone, days] of [
      ["Europe/Berlin", [4]],
      ["America/New_York", [4]],
      ["Pacific/Auckland", [3, 1]],
    ] as const) {
      const grouped = groupByTime(rows, {
        index: "at",
        unit: "day",
        values: { v: "sum" },
        timeZone,
      });
      expect(
        grouped.map((row) => row.v),
        timeZone,
      ).toEqual(days);
      expect(grouped[0]?.at).toBe("2026-03-01");
    }
  });

  it("counts days on the calendar of the zone, also those of 23 and 25 hours", () => {
    const hours = (from: string, count: number) =>
      all(count).map((i) => ({ at: Date.parse(from) + i * 3_600_000, v: 1 }));
    const count = (rows: { at: number; v: number }[], timeZone: string) =>
      groupByTime(rows, { index: "at", unit: "day", values: { v: "sum" }, timeZone });
    expect(count(hours("2026-03-28T23:00Z", 23 + 24), "Europe/Berlin")).toEqual([
      { at: "2026-03-29", v: 23 },
      { at: "2026-03-30", v: 24 },
    ]);
    expect(count(hours("2026-11-01T04:00Z", 25 + 24), "America/New_York")).toEqual([
      { at: "2026-11-01", v: 25 },
      { at: "2026-11-02", v: 24 },
    ]);
  });

  it("keeps the hour that occurs twice apart, and has no row for the one that never was", () => {
    const at = (from: string, to: string) =>
      groupByTime(
        [
          { at: from, v: 1 },
          { at: to, v: 2 },
        ],
        { index: "at", unit: "hour", values: { v: "sum" }, timeZone: "Europe/Berlin" },
      );
    expect(at("2026-10-25T00:10Z", "2026-10-25T02:10Z")).toEqual([
      { at: "2026-10-25T02:00:00+02:00", v: 1 },
      { at: "2026-10-25T02:00:00+01:00", v: null },
      { at: "2026-10-25T03:00:00+01:00", v: 2 },
    ]);
    expect(at("2026-03-29T00:30Z", "2026-03-29T01:30Z")).toEqual([
      { at: "2026-03-29T01:00:00+01:00", v: 1 },
      { at: "2026-03-29T03:00:00+02:00", v: 2 },
    ]);
  });

  it("starts an hour on the zone's own clock, where that is half an hour off", () => {
    const rows = [{ at: "2026-01-01T00:10Z", v: 1 }];
    const start = (timeZone: string) =>
      groupByTime(rows, { index: "at", unit: "hour", values: { v: "sum" }, timeZone })[0]?.at;
    expect(start("Asia/Kolkata")).toBe("2026-01-01T05:00:00+05:30");
    expect(start("Asia/Kathmandu")).toBe("2026-01-01T05:00:00+05:45");
    expect(start("America/St_Johns")).toBe("2025-12-31T20:00:00-03:30");
    expect(start("UTC")).toBe("2026-01-01T00:00:00Z");
  });

  it("puts a day whose midnight never was in its place, and has none for a day that was left out", () => {
    const days = (from: string, to: string, timeZone: string) =>
      groupByTime(
        [
          { at: from, v: 1 },
          { at: to, v: 1 },
        ],
        { index: "at", unit: "day", values: { v: "sum" }, timeZone },
      );
    // São Paulo went from 00:00 to 01:00 on 4 November 2018.
    expect(days("2018-11-03", "2018-11-04", "America/Sao_Paulo")).toEqual([
      { at: "2018-11-03", v: 1 },
      { at: "2018-11-04", v: 1 },
    ]);
    // Samoa went from 29 to 31 December 2011.
    expect(days("2011-12-29", "2011-12-31", "Pacific/Apia")).toEqual([
      { at: "2011-12-29", v: 1 },
      { at: "2011-12-31", v: 1 },
    ]);
  });

  it("has a row for an hour that a clock change cuts short", () => {
    const hours = (from: string, to: string, timeZone: string) =>
      groupByTime(
        [
          { at: from, v: 1 },
          { at: to, v: 1 },
        ],
        { index: "at", unit: "hour", values: { v: "sum" }, timeZone },
      ).map((row) => row.at);
    // From 2:00 to 2:30.
    expect(hours("2026-10-03T14:42Z", "2026-10-03T16:42Z", "Australia/Lord_Howe")).toEqual([
      "2026-10-04T01:00:00+10:30",
      "2026-10-04T02:00:00+11:00",
      "2026-10-04T03:00:00+11:00",
    ]);
    // From 2:45 to 3:45, so both hours seem to begin at the same moment.
    expect(hours("2026-09-26T13:20Z", "2026-09-26T14:20Z", "Pacific/Chatham")).toEqual([
      "2026-09-27T02:00:00+12:45",
      "2026-09-27T03:00:00+13:45",
      "2026-09-27T04:00:00+13:45",
    ]);
  });

  it("knows the minute a clock changes, also off the quarter hour", () => {
    // At 00:01 to 01:01.
    const rows = [{ at: "2011-03-13T01:11", v: 1 }];
    expect(
      groupByTime(rows, {
        index: "at",
        unit: "minute",
        values: { v: "sum" },
        timeZone: "America/St_Johns",
      }),
    ).toEqual([{ at: "2011-03-13T01:11:00-02:30", v: 1 }]);
  });

  it("starts weeks on Monday, and quarters and years on their first day", () => {
    const rows = [
      { at: "2025-12-31", v: 1 },
      { at: "2026-01-04", v: 1 },
      { at: "2026-01-05", v: 1 },
    ];
    const starts = (unit: "week" | "quarter" | "year" | "minute" | "second") =>
      groupByTime(unit === "minute" || unit === "second" ? rows.slice(0, 1) : rows, {
        index: "at",
        unit,
        values: { v: "sum" },
      });
    expect(starts("week")).toEqual([
      { at: "2025-12-29", v: 2 },
      { at: "2026-01-05", v: 1 },
    ]);
    expect(starts("quarter").map((row) => row.at)).toEqual(["2025-10-01", "2026-01-01"]);
    expect(starts("year").map((row) => row.at)).toEqual(["2025-01-01", "2026-01-01"]);
    expect(starts("minute")).toEqual([{ at: "2025-12-31T00:00:00Z", v: 1 }]);
    expect(starts("second")).toEqual([{ at: "2025-12-31T00:00:00Z", v: 1 }]);
  });

  it("reads a month and a year as their first day", () => {
    const rows = [
      { at: "2026", v: 1 },
      { at: "2026-02", v: 2 },
      { at: "2026-13", v: 9 },
    ];
    expect(groupByTime(rows, { index: "at", unit: "month", values: { v: "sum" } })).toEqual([
      { at: "2026-01-01", v: 1 },
      { at: "2026-02-01", v: 2 },
    ]);
  });

  it("holds dates before 1970 and below the year 100", () => {
    const rows = [
      { at: "0099-12-31", v: 1 },
      { at: "0100-01-01", v: 1 },
    ];
    expect(groupByTime(rows, { index: "at", unit: "month", values: { v: "sum" } })).toEqual([
      { at: "0099-12-01", v: 1 },
      { at: "0100-01-01", v: 1 },
    ]);
    const early = [{ at: -1, v: 1 }];
    expect(groupByTime(early, { index: "at", unit: "week", values: { v: "sum" } })).toEqual([
      { at: "1969-12-29", v: 1 },
    ]);
  });

  it("holds huge numbers", () => {
    const rows = [
      { at: "2026-01-01", v: 1.5e308 },
      { at: "2026-01-01", v: 1.5e308 },
    ];
    const by = (v: "sum" | "mean" | "median") =>
      groupByTime(rows, { index: "at", unit: "day", values: { v } })[0]?.v;
    expect(by("sum")).toBeNull();
    expect(by("mean")).toBe(1.5e308);
    expect(by("median")).toBe(1.5e308);
  });

  it("says so when one stray time would make millions of rows", () => {
    const rows = [
      { at: 0, v: 1 },
      { at: "2026-01-01", v: 1 },
    ];
    expect(() => groupByTime(rows, { index: "at", unit: "minute", values: { v: "sum" } })).toThrow(
      /1970-01-01T00:00:00Z.*2026-01-01T00:00:00Z/,
    );
    expect(groupByTime(rows, { index: "at", unit: "year", values: { v: "sum" } })).toHaveLength(57);
  });

  it("groups 5,000 hours by day in a few milliseconds in a zone with clock changes", () => {
    const rows = all(5_000).map((i) => ({ at: Date.UTC(2026, 0, 1) + i * 3_600_000, v: i }));
    const group = () =>
      groupByTime(rows, {
        index: "at",
        unit: "day",
        values: { v: "sum" },
        timeZone: "Europe/London",
      });
    expect(group()).toHaveLength(209);
    expect(best(group)).toBeLessThan(50);
  });

  it("gives rows that a chart takes, and refuses keys that aren't there", () => {
    const rows = groupByTime(orders, { index: "at", unit: "day", values: { total: "sum" } });
    type Row = (typeof rows)[number];
    expectTypeOf<Row["at"]>().toEqualTypeOf<string>();
    expectTypeOf<Row["total"]>().toEqualTypeOf<number | null>();
    expectTypeOf<NumericKey<Row>>().toEqualTypeOf<"total">();
    expectTypeOf<LabelKey<Row>>().toEqualTypeOf<"at" | "total">();
    const mistakes = () => [
      // @ts-expect-error no such field
      groupByTime(orders, { index: "day", unit: "day", values: { total: "sum" } }),
      // @ts-expect-error a text can't be summed
      groupByTime(orders, { index: "at", unit: "day", values: { total: "sum", note: "sum" } }),
      // @ts-expect-error no such way
      groupByTime(orders, { index: "at", unit: "day", values: { total: "average" } }),
      // @ts-expect-error no such unit
      groupByTime(orders, { index: "at", unit: "days", values: { total: "sum" } }),
    ];
    expect(mistakes).toBeTypeOf("function");
  });
});
