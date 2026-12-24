import { describe, expect, it } from "vitest";
import type { ChartFrameView } from "../hooks/chart-context.js";
import { indexScale, valueScale } from "./chart-scales.js";
import {
  areaOf,
  areasOf,
  boxOf,
  dragged,
  gripAt,
  maskOf,
  nextStop,
  pointerFor,
  rectOf,
  rowsWithin,
} from "./chart-selection.js";

interface Options {
  names?: boolean;
  level?: boolean;
  reverse?: boolean;
  log?: boolean;
}

/** As much of a chart as these functions ask for: five rows, and values from 0 to 100, or on a log axis from 1. */
function frame({ names, level, reverse, log }: Options = {}): ChartFrameView {
  const scale = names
    ? indexScale(["a", "b", "c", "d", "e"], { kind: "label", mode: "band" })
    : indexScale([0, 25, 50, 75, 100], { kind: "number", mode: "point" });
  const start = valueScale(log ? [1, 1000] : [0, 100], { kind: log ? "log" : "linear" });
  const y = (value: number) =>
    !level !== Boolean(reverse) ? 100 - start.at(value) : start.at(value);
  return {
    orientation: level ? "horizontal" : "vertical",
    rows: ["a", "b", "c", "d", "e"],
    order: [0, 1, 2, 3, 4],
    indexScale: scale,
    valueScales: { start, end: null },
    indexTicks: names ? [{ row: 0, place: 10, text: "a" }] : [{ row: null, place: 0, text: "0" }],
    ticks: start.ticks.map((value) => ({ value, place: y(value), text: String(value) })),
    x: (row: number) => scale.at(scale.values[row]),
    y,
  } as unknown as ChartFrameView;
}
const near = (numbers: readonly number[]) =>
  numbers.map((number) => Math.round(number * 100) / 100);

describe("rectOf and areaOf", () => {
  it.each<[string, Options]>([
    ["upright", {}],
    ["horizontal", { level: true }],
    ["with large values below", { reverse: true }],
    ["on an axis of names", { names: true }],
    ["horizontal with names", { names: true, level: true }],
  ])("give the same box back, %s", (_, options) => {
    const chart = frame(options);
    const area = { from: 1, to: 3, low: 20, high: 60 };
    expect(areaOf(chart, rectOf(chart, area), "both")).toEqual(area);
    expect(areaOf(chart, rectOf(chart, area), "both", true)).toEqual(area);
  });

  it("have no limit where a side is left out", () => {
    const chart = frame();
    expect(rectOf(chart, { from: 25 })).toEqual({ x: [25, Infinity], y: [-Infinity, Infinity] });
    expect(areaOf(chart, rectOf(chart, { from: 25 }), "index")).toEqual({ from: 25, to: 100 });
    expect(areaOf(chart, { x: [0, 50], y: [0, 50] }, "value")).toEqual({ low: 50, high: 100 });
  });

  it("round to what a pointer can tell apart, away from the middle", () => {
    const { from = 0, to = 0 } = areaOf(frame(), { x: [33.33333, 66.66666], y: [0, 0] }, "index");
    expect(from).toBeLessThanOrEqual(33.33333);
    expect(to).toBeGreaterThanOrEqual(66.66666);
    expect(String(from).length).toBeLessThan(6);
    // On a log axis small values keep their digits.
    const { low = 0 } = areaOf(frame({ log: true }), { x: [0, 0], y: [50, 99] }, "value");
    expect(low).toBeGreaterThan(1);
    expect(low).toBeLessThan(1.1);
  });

  it("take the rows that are touched on an axis of names", () => {
    const chart = frame({ names: true });
    const rows = (x: [number, number]) => {
      const { from, to } = areaOf(chart, { x, y: [0, 100] }, "index");
      return [from, to];
    };
    expect(rows([25, 26])).toEqual([1, 1]);
    expect(rows([39, 41])).toEqual([1, 2]);
    expect(rows([20, 60])).toEqual([1, 2]);
    expect(rows([0, 100])).toEqual([0, 4]);
  });
});

describe("dragged and gripAt", () => {
  const rect = { x: [20, 60], y: [20, 60] } as const;
  const size = { width: 200, height: 200 };

  it("tell sides, corners and the inside of a box apart", () => {
    expect(gripAt(rect, { x: 21, y: 40 }, size)).toEqual({ x: -1, y: 0 });
    expect(gripAt(rect, { x: 61, y: 59 }, size)).toEqual({ x: 1, y: 1 });
    expect(gripAt(rect, { x: 40, y: 40 }, size)).toEqual({ x: 0, y: 0 });
    expect(gripAt(rect, { x: 70, y: 40 }, size)).toBeNull();
    // Twelve pixels wide, and still one to move it by.
    expect(gripAt({ x: [20, 26], y: [20, 60] }, { x: 23, y: 40 }, size)).toEqual({ x: 0, y: 0 });
    expect(gripAt({ x: [20, 60], y: [-Infinity, Infinity] }, { x: 40, y: 0 }, size)).toEqual({
      x: 0,
      y: 0,
    });
    expect([
      pointerFor({ x: 1, y: 1 }),
      pointerFor({ x: 1, y: -1 }),
      pointerFor({ x: 0, y: 1 }),
    ]).toEqual(["nwse-resize", "nesw-resize", "ns-resize"]);
  });

  it("stop a whole box at the edge, and let a side pass the other", () => {
    expect(dragged(rect, { x: 0, y: 0 }, { x: 90, y: -10 })).toEqual({ x: [60, 100], y: [10, 50] });
    expect(dragged(rect, { x: -1, y: 0 }, { x: 60, y: 9 })).toEqual({ x: [60, 80], y: [20, 60] });
    expect(
      dragged({ x: [20, 60], y: [-Infinity, Infinity] }, { x: 0, y: 0 }, { x: 5, y: 5 }),
    ).toEqual({ x: [25, 65], y: [-Infinity, Infinity] });
    // One that a zoom has partly moved out of sight isn't pulled in by a drag along the other axis.
    expect(dragged({ x: [-20, 30], y: [20, 60] }, { x: 0, y: 0 }, { x: 0, y: 5 }).x).toEqual([
      -20, 30,
    ]);
  });
});

describe("rowsWithin", () => {
  it("counts a row once, in the order of the data, with those on the edge", () => {
    const places = [
      { row: 3, x: 10, y: 10 },
      { row: 1, x: 20, y: 20 },
      { row: 1, x: 22, y: 90 },
      { row: 2, x: 50, y: 20 },
    ];
    expect(rowsWithin(places, [{ x: [10, 30], y: [0, 100] }])).toEqual([1, 3]);
    expect(rowsWithin(places, [])).toEqual([]);
  });

  it("finds the rows among 10,000 in a moment", () => {
    const places = Array.from({ length: 10_000 }, (_, row) => ({ row, x: row / 100, y: 50 }));
    const start = performance.now();
    expect(rowsWithin(places, [{ x: [10, 20], y: [0, 100] }])).toHaveLength(1001);
    expect(performance.now() - start).toBeLessThan(200);
  });
});

describe("nextStop", () => {
  it("goes to the next row or the next tick, and stops at the last", () => {
    const chart = frame();
    expect(nextStop(chart, "x", 25, 1)).toBe(50);
    expect(nextStop(chart, "x", 60, -1)).toBe(50);
    expect(nextStop(chart, "x", 100, 1)).toBe(100);
    expect(near([nextStop(chart, "y", 100, -1)])[0]).toBeLessThan(100);
    expect(nextStop(frame({ names: true, level: true }), "y", 10, 1)).toBeCloseTo(30);
  });
});

describe("the boxes of a selection", () => {
  it("go into one value and come out again", () => {
    const areas = [{ from: 1 }, { from: 2 }, { from: 3 }];
    expect(boxOf(areas)).toEqual({ from: 3, kept: [{ from: 1 }, { from: 2 }] });
    expect(areasOf(boxOf(areas))).toEqual(areas);
    expect(areasOf(null)).toEqual([]);
    expect(boxOf([])).toBeNull();
  });

  it("make a mask with a layer for each, and one for the rest", () => {
    const mask = maskOf([{ x: [25, 75], y: [-Infinity, Infinity] }]);
    expect(mask.split("linear-gradient")).toHaveLength(3);
    // Half as wide as the plot, in the middle of what is left.
    expect(mask).toContain("50% -12px/50% calc(100% + 24px)");
    expect(mask).toContain("rgb(0 0 0/0.25)");
  });
});
