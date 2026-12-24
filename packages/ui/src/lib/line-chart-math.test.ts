import { describe, expect, it } from "vitest";
import {
  clipOf,
  extremesOf,
  forecastRows,
  gapClip,
  type LineChartZone,
  rebaseLines,
  rowPlaces,
  summarizeLines,
  zoneAt,
  zoneBands,
} from "./line-chart-math.js";

describe("rowPlaces and forecastRows", () => {
  it("counts rows, times and numbers as the chart's range does", () => {
    expect(rowPlaces(["a", "b"], "label", "UTC")).toEqual([0, 1]);
    expect(rowPlaces(["1970-01-02", "soon", null], "time", "UTC")).toEqual([
      86_400_000,
      null,
      null,
    ]);
    expect(rowPlaces([3, "4", "", null, Number.NaN], "number", "UTC")).toEqual([
      3,
      4,
      null,
      null,
      null,
    ]);
  });

  it("takes the rows from a place on, in whatever order they stand", () => {
    expect([...forecastRows([5, 1, null, 3], 3)]).toEqual([0, 3]);
    expect(forecastRows([1, 2], null).size).toBe(0);
  });
});

it("sums up lines by the place of their rows, which it calls as the axis does", () => {
  const say = (kind: "label" | "time" | "number") =>
    summarizeLines(
      [{ label: "A", values: [3, 9, 1] }],
      ["b", "x", "a"],
      [5, null, 0],
      kind,
      "UTC",
      "en-US",
      {
        formatValue: String,
        text: { change: "{series} {first} at {firstAt}, {last} at {lastAt}", missing: "" },
      },
    );
  expect(say("label")).toBe("A 1 at a, 3 at b");
  expect(say("number")).toBe("A 1 at 0, 3 at 5");
  expect(say("time")).toMatch(/^A 1 at .*1970.*, 3 at .*1970/);
  expect(summarizeLines([], ["a"], [0], "label", "UTC", "en-US", { formatValue: String })).toBe("");
});

describe("rebaseLines", () => {
  const places = [0, 1, 2, 3];

  it("starts each line at its first value in sight", () => {
    const lines = [
      [50, 100, 150, null],
      [null, 10, 5, 20],
    ];
    expect(rebaseLines(lines, places, null, "percent")).toEqual({
      bases: [50, 10],
      lines: [
        [0, 1, 2, null],
        [null, 0, -0.5, 1],
      ],
    });
    expect(rebaseLines(lines, places, [1, 3], "index").lines).toEqual([
      [50, 100, 150, null],
      [null, 100, 50, 200],
    ]);
  });

  it("goes by time and not by the order of the rows", () => {
    expect(rebaseLines([[30, 20, 10]], [3, 2, 1], null, "index").lines[0]).toEqual([300, 200, 100]);
  });

  it("leaves out a line that starts at 0, and in hundreds one from below 0", () => {
    const { bases, lines } = rebaseLines(
      [
        [0, 5],
        [-10, 5],
        [null, null],
      ],
      [0, 1],
      null,
      "index",
    );
    expect(bases).toEqual([0, -10, null]);
    expect(lines).toEqual([
      [null, null],
      [null, null],
      [null, null],
    ]);
    // From -10 up to 5 is a gain.
    expect(rebaseLines([[-10, 5]], [0, 1], null, "percent").lines).toEqual([[0, 1.5]]);
  });
});

describe("zones", () => {
  const zones: LineChartZone[] = [
    { to: 2, tone: "warning", label: "Too cold" },
    { from: 8, tone: "error", label: "Too warm" },
  ];

  it("finds the zone of a value, with its limits", () => {
    expect([1, 2, 5, 8, 9].map((value) => zoneAt(zones, value)?.label)).toEqual([
      "Too cold",
      "Too cold",
      undefined,
      "Too warm",
      "Too warm",
    ]);
  });

  it("cuts the axis at every limit, from the bottom up", () => {
    expect(zoneBands(zones, (value) => 100 - value * 10)).toEqual([
      { tone: "warning", top: 80, bottom: null },
      { tone: null, top: 20, bottom: 80 },
      { tone: "error", top: null, bottom: 20 },
    ]);
    // Small values on top.
    expect(zoneBands(zones, (value) => value * 10)[0]).toEqual({
      tone: "warning",
      top: null,
      bottom: 20,
    });
    expect(zoneBands([], (value) => value)).toEqual([{ tone: null, top: null, bottom: null }]);
  });

  it("leaves out what lies below a limit that has no place on the axis", () => {
    const log = (value: number) => (value > 0 ? 100 - Math.log10(value) * 50 : Number.NaN);
    expect(zoneBands([{ from: 0, to: 10, tone: "success", label: "" }], log)).toEqual([
      { tone: "success", top: 50, bottom: null },
      { tone: null, top: null, bottom: 50 },
    ]);
  });
});

describe("clips", () => {
  it("parts a line at its last certain value, behind the dot", () => {
    const all = { top: null, bottom: null };
    expect(clipOf(all, 60, false)).toBe("inset(-1rem calc(40% - 4px) -1rem -1rem)");
    expect(clipOf(all, 60, true)).toBe("inset(-1rem -1rem -1rem calc(60% + 4px))");
    expect(clipOf(all, Number.NEGATIVE_INFINITY, true)).toBe("inset(-1rem -1rem -1rem -1rem)");
    expect(clipOf({ top: 20, bottom: 80 }, 0, null)).toBe("inset(20% -1rem 20% -1rem)");
  });

  it("holds the stretches over missing values, and not those before the first or after the last", () => {
    const x = (row: number) => row * 10;
    expect(gapClip([0, 1, 2, 3, 4, 5], [null, 1, null, null, 2, null], x)).toBe(
      "polygon(10% -1rem,10% calc(100% + 1rem),40% calc(100% + 1rem),40% -1rem)",
    );
    expect(gapClip([0, 1, 2], [1, 2, 3], x)).toBe("");
  });
});

it("finds the first of the highest and of the lowest values", () => {
  expect(extremesOf([1, 2, 3, 4], [99, 5, 7, 7, 5])).toEqual([
    { row: 2, value: 7, highest: true },
    { row: 1, value: 5, highest: false },
  ]);
  expect(extremesOf([0, 1], [4, 4])).toEqual([{ row: 0, value: 4, highest: true }]);
  expect(extremesOf([0], [null])).toEqual([]);
});
