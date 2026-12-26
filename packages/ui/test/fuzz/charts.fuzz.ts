/** Axes, ticks, bins and means: a chart draws whatever numbers and times it gets. */
import * as fc from "fast-check";
import { expect } from "vitest";
import { groupByTime, sampleLine } from "../../src/lib/chart-sampling.js";
import { indexScale, valueScale } from "../../src/lib/chart-scales.js";
import { bins, movingAverage, percentile, quartiles } from "../../src/lib/chart-stats.js";
import { formatTime, readTime, timeTicks, timeTickTexts } from "../../src/lib/chart-time.js";
import { toWallTime } from "../../src/lib/time-zone.js";
import { holds, reads } from "./fuzz.js";

/** Small ones, large ones, whole ones, equal ones: what data is made of. */
const number = fc.oneof(
  fc.integer({ min: -20, max: 20 }),
  fc.integer({ min: -1e9, max: 1e9 }),
  fc.integer({ min: -1000, max: 1000 }).map((value) => value / 100),
  fc.double({ min: -1e12, max: 1e12, noNaN: true }),
  fc.double({ min: -1e-6, max: 1e-6, noNaN: true }),
);
const anyNumber = fc.oneof(
  { weight: 9, arbitrary: number },
  {
    weight: 1,
    arbitrary: fc.constantFrom(null, undefined, Number.NaN, Infinity, -Infinity, 1e300, 5e-324),
  },
);
const values = fc.array(anyNumber, { maxLength: 30 });
const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/** What every axis promises. */
function checkAxis({
  domain: [from, to],
  ticks,
  at,
}: Pick<ReturnType<typeof valueScale>, "domain" | "ticks" | "at">) {
  expect(from).toBeLessThan(to);
  expect(at(from)).toBeCloseTo(0, 6);
  expect(at(to)).toBeCloseTo(100, 6);
  for (const [i, tick] of ticks.entries()) {
    expect(tick).toBeGreaterThanOrEqual(from);
    expect(tick).toBeLessThanOrEqual(to);
    if (i > 0) expect(tick).toBeGreaterThan(ticks[i - 1] as number);
  }
}
holds(
  "valueScale has an axis with ticks for any values",
  [
    values,
    fc.record(
      {
        kind: fc.constantFrom(
          "linear" as const,
          "log" as const,
          "symlog" as const,
          "time" as const,
        ),
        baseline: fc.constantFrom("zero" as const, "data" as const),
        min: anyNumber,
        max: anyNumber,
        ticks: fc.integer({ min: 0, max: 30 }),
      },
      { requiredKeys: [] },
    ),
  ],
  (given, { min, max, ...options }) => {
    // The charts read every time first: a number that no Date can hold is none.
    const read = (value: number | null | undefined) =>
      options.kind === "time" ? readTime(value) : value;
    const values = given.map(read);
    const ends = { min: read(min) ?? undefined, max: read(max) ?? undefined };
    const scale = valueScale(values, { ...options, ...ends });
    checkAxis(scale);
    expect(scale.ticks.length).toBeLessThanOrEqual(65);
    if (options.kind !== "time") expect(scale.ticks.length).toBeGreaterThanOrEqual(2);
    const isLog = options.kind === "log";
    const [from, to] = scale.domain;
    for (const [i, value] of values.entries()) {
      if (!isNumber(value) || Math.abs(value) > 1e300 || (isLog && value < 1e-300)) continue;
      const place = scale.at(value);
      if (ends.min === undefined && ends.max === undefined) {
        expect(place).toBeGreaterThanOrEqual(-1e-6);
        expect(place).toBeLessThanOrEqual(100 + 1e-6);
      }
      if (value < from || value > to) continue;
      // Where the pointer is on a value, that value is the nearest: or one that is drawn at its place.
      const near = scale.nearest(place);
      expect(near).not.toBeNull();
      expect(scale.at(values[near ?? i])).toBeCloseTo(place, 6);
    }
  },
);
holds(
  "indexScale has a place for each row, in order",
  [
    fc.array(anyNumber, { minLength: 1, maxLength: 30 }),
    fc.constantFrom("label" as const, "time" as const, "number" as const),
    fc.constantFrom("point" as const, "band" as const),
    fc.integer({ min: 1, max: 12 }),
  ],
  (rows, kind, mode, ticks) => {
    const scale = indexScale(rows as number[], { kind, mode, ticks });
    const drawn = scale.values.filter((value) => value !== null);
    const places = [...drawn].sort((a, b) => a - b).map(scale.at);
    for (const [i, place] of places.entries()) {
      expect(place).toBeGreaterThanOrEqual(-1e-6);
      expect(place).toBeLessThanOrEqual(100 + 1e-6);
      if (i > 0) expect(place).toBeGreaterThanOrEqual(places[i - 1] as number);
    }
    for (const [row, value] of scale.values.entries()) {
      if (value === null) continue;
      const near = scale.nearest(scale.at(value));
      expect(scale.at(scale.values[near ?? row])).toBeCloseTo(scale.at(value), 6);
      const { from, to } = scale.extent(row);
      expect(to).toBeGreaterThanOrEqual(from);
    }
    const [from, to] = scale.domain;
    for (const tick of scale.ticks) {
      expect(tick).toBeGreaterThanOrEqual(from);
      expect(tick).toBeLessThanOrEqual(to);
    }
  },
);

const zone = fc.constantFrom(
  ...["UTC", "Europe/Berlin", "America/New_York", "America/Sao_Paulo", "Asia/Kolkata"],
  ...["Asia/Kathmandu", "Australia/Lord_Howe", "Pacific/Apia", "Africa/Casablanca"],
);
const moment = fc.integer({ min: Date.UTC(1990, 0), max: Date.UTC(2040, 0) });
const length = fc.oneof(fc.integer({ min: 1, max: 9e7 }), fc.integer({ min: 1, max: 3e11 }));
holds(
  "timeTicks stand on the clock of their zone, inside the axis, and are neither few nor many",
  [moment, length, fc.integer({ min: 3, max: 12 }), zone],
  (from, length, count, timeZone) => {
    const { ticks, unit } = timeTicks(from, from + length, count, timeZone);
    expect(ticks.length).toBeLessThanOrEqual(2 * count + 1);
    for (const [i, tick] of ticks.entries()) {
      expect(tick).toBeGreaterThanOrEqual(from);
      expect(tick).toBeLessThanOrEqual(from + length);
      if (i > 0) expect(tick).toBeGreaterThan(ticks[i - 1] as number);
      const wall = toWallTime(tick, timeZone, { seconds: true });
      if (unit === "minute" || unit === "hour") expect(wall.slice(17)).toBe("00");
      if (unit === "month" || unit === "quarter") expect(wall.slice(8, 10)).toBe("01");
      if (unit === "year") expect(wall.slice(5, 10)).toBe("01-01");
      // Midnight, but where the clocks skip it.
      if (["day", "week", "month"].includes(unit) && !wall.endsWith("T00:00:00")) {
        expect(toWallTime(tick - 1000, timeZone).slice(0, 10) < wall.slice(0, 10)).toBe(true);
      }
    }
    for (const { text } of timeTickTexts(ticks, unit, "en", timeZone)) expect(text).not.toBe("");
  },
);

const times = [
  ..."0123456789-:.,TZ+ zt",
  ...[
    "2026",
    "-12",
    "-24",
    "T14:30",
    ":59",
    ".123",
    "+01:00",
    "-0530",
    "24:00",
    "٣",
    "00:00",
    "\n",
  ],
];
reads("readTime", times, (text) => {
  for (const timeZone of ["UTC", "Europe/Berlin"]) {
    const time = readTime(text, timeZone);
    if (time !== null) expect(formatTime(time, "millisecond", "en", timeZone)).not.toBe("");
  }
});
holds(
  "readTime reads ISO texts as Date does",
  [
    fc.date({ min: new Date(-62e12), max: new Date(253e12), noInvalidDate: true }),
    fc.integer({ min: -1439, max: 1439 }),
  ],
  (date, offset) => {
    expect(readTime(date.toISOString())).toBe(date.getTime());
    const sign = offset < 0 ? "-" : "+";
    const pad = (value: number) => String(value).padStart(2, "0");
    const zone = `${sign}${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`;
    const text = `${date.toISOString().slice(0, 19)}${zone}`;
    expect(readTime(text)).toBe(Date.parse(text));
  },
);

const limits = { min: number, max: number };
holds(
  "bins stand side by side and count every value once",
  [
    values,
    fc.oneof(
      fc.record({ count: fc.integer({ min: -1, max: 300 }), ...limits }, { requiredKeys: [] }),
      fc.record(
        { width: fc.double({ min: 1e-9, max: 1e9, noNaN: true }), ...limits },
        { requiredKeys: ["width"] },
      ),
      fc.record({ edges: fc.array(number, { maxLength: 6 }) }),
    ),
  ],
  (values, options) => {
    const row = bins(values, options);
    expect(row.length).toBeLessThanOrEqual(202);
    const ends = "edges" in options ? options.edges : [];
    const { min = -Infinity, max = Infinity } = "edges" in options ? {} : options;
    const [least, most] = ends.length > 0 ? [Math.min(...ends), Math.max(...ends)] : [min, max];
    const kept = values.filter(isNumber).filter((value) => value >= least && value <= most);
    if (!("edges" in options)) expect(row.length > 0).toBe(kept.length > 0);
    let sum = 0;
    for (const [i, { from, to, count }] of row.entries()) {
      expect(from).toBeLessThan(to);
      if (i > 0) expect(from).toBe(row[i - 1]?.to);
      const isLast = i === row.length - 1;
      expect(count).toBe(
        kept.filter((value) => value >= from && (value < to || (isLast && value === to))).length,
      );
      sum += count;
    }
    if (row.length > 0) expect(sum).toBe(kept.length);
  },
);
holds(
  "percentile and quartiles stand between the smallest value and the largest, in order",
  [
    values,
    fc.double({ min: 0, max: 100, noNaN: true }),
    fc.double({ min: 0, max: 100, noNaN: true }),
  ],
  (values, one, two) => {
    const kept = values.filter(isNumber).sort((a, b) => a - b);
    const box = quartiles(values);
    if (kept.length === 0) {
      expect(box).toBeNull();
      expect(percentile(values, one)).toBeNull();
      return;
    }
    // A billionth of slack for what a straight line between two numbers loses in its last digit.
    const slack = Math.max(...kept.map(Math.abs)) * 1e-9;
    const inOrder = (all: readonly (number | null | undefined)[]) => {
      for (const [i, value] of all.entries())
        if (i > 0) expect(value).toBeGreaterThanOrEqual((all[i - 1] as number) - slack);
    };
    const [least, most] = [Math.min(one, two), Math.max(one, two)];
    inOrder([kept[0], percentile(values, least), percentile(values, most), kept.at(-1)]);
    inOrder([box?.min, box?.low, box?.q1, box?.median, box?.q3, box?.high, box?.max]);
    expect(box?.count).toBe(kept.length);
    for (const value of box?.outliers ?? []) expect(kept).toContain(value);
  },
);
holds(
  "movingAverage is the mean of the rows before it",
  [
    fc.array(fc.option(fc.integer({ min: -1e6, max: 1e6 })), { maxLength: 40 }),
    fc.integer({ min: 1, max: 12 }),
  ],
  (values, size) => {
    const averages = movingAverage(values, size);
    for (const [i, value] of values.entries()) {
      const rows = values
        .slice(0, i + 1)
        .filter(isNumber)
        .slice(-size);
      if (value === null || rows.length < size) expect(averages[i]).toBeNull();
      else expect(averages[i]).toBeCloseTo(rows.reduce((sum, row) => sum + row, 0) / size, 6);
    }
  },
);
holds(
  "sampleLine keeps the ends, the peaks and the gaps",
  [fc.array(fc.option(number, { freq: 12 }), { maxLength: 300 }), fc.integer({ min: 4, max: 120 })],
  (heights, max) => {
    const points = heights.map((y, x) => ({ x, y }));
    const kept = sampleLine(points, max);
    for (const [i, index] of kept.entries())
      if (i > 0) expect(index).toBeGreaterThan(kept[i - 1] ?? 0);
    const drawn = points.filter(({ y }) => y !== null);
    const shown = kept.flatMap((index) => points[index]?.y ?? []);
    if (drawn.length === 0) return;
    const ys = drawn.map(({ y }) => y as number);
    expect(Math.max(...shown)).toBe(Math.max(...ys));
    expect(Math.min(...shown)).toBe(Math.min(...ys));
    expect(kept).toContain(drawn[0]?.x);
    expect(kept).toContain(drawn.at(-1)?.x);
    // A line that is whole stays whole, and one with gaps has at least one of each still in it.
    const pieces = (all: readonly (number | null | undefined)[]) =>
      all.filter((y, i) => y !== null && (i === 0 || all[i - 1] === null)).length;
    expect(pieces(kept.map((index) => points[index]?.y))).toBe(pieces(heights));
    if (!heights.includes(null)) expect(kept.length).toBeLessThanOrEqual(max);
  },
);
holds(
  "groupByTime puts every row into one period, and leaves no period out",
  [
    fc.array(fc.tuple(fc.integer({ min: Date.UTC(2025, 0), max: Date.UTC(2027, 0) }), number), {
      minLength: 1,
      maxLength: 20,
    }),
    fc.constantFrom(
      "day" as const,
      "week" as const,
      "month" as const,
      "quarter" as const,
      "year" as const,
    ),
    zone,
  ],
  (all, unit, timeZone) => {
    const rows = all.map(([at, value]) => ({ at, value, rows: 1 }));
    const groups = groupByTime(rows, {
      index: "at",
      unit,
      timeZone,
      values: { rows: "sum", value: "max" },
    });
    const sum = groups.reduce((total, group) => total + (group.rows ?? 0), 0);
    expect(sum).toBe(rows.length);
    // Each period begins on its day, and the next one follows it.
    for (const [i, { at }] of groups.entries()) {
      expect(at).toMatch(/^\d{4}-\d\d-\d\d$/);
      const day = new Date(`${at}T00:00Z`);
      if (unit === "week") expect(day.getUTCDay()).toBe(1);
      if (unit !== "day" && unit !== "week") expect(day.getUTCDate()).toBe(1);
      const days = i > 0 ? (day.getTime() - Date.parse(`${groups[i - 1]?.at}T00:00Z`)) / 864e5 : 0;
      expect(days).toBeLessThanOrEqual(
        { day: 1, week: 7, month: 31, quarter: 92, year: 366 }[unit],
      );
    }
    const first = toWallTime(Math.min(...rows.map(({ at }) => at)), timeZone).slice(0, 10);
    expect((groups[0]?.at ?? "") <= first).toBe(true);
  },
);
