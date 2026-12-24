import { describe, expect, it } from "vitest";
import {
  ownStretches,
  shiftOf,
  traceAxis,
  traceRows,
  traceTicks,
  traceTime,
} from "./trace-chart-rows.js";
import { buildTrace, type TraceNode } from "./trace-tree.js";

const HOUR = 3_600_000;

describe("traceAxis", () => {
  // 20 s of work, a night of 8 hours, and 10 s of work.
  const night = [{ offset: 20_000, length: 8 * HOUR }];
  const total = 8 * HOUR + 30_000;

  it("draws a pause longer than all the work as a narrow stretch", () => {
    const axis = traceAxis(total, night, true);
    expect(axis.length).toBeCloseTo(32_400);
    expect(axis.at(20_000)).toBeCloseTo(20_000);
    expect(axis.at(20_000 + 8 * HOUR)).toBeCloseTo(22_400);
    expect(axis.at(total)).toBeCloseTo(axis.length);
    for (const time of [0, 5000, 20_000, 4 * HOUR, total]) {
      expect(axis.invert(axis.at(time)) / 1000).toBeCloseTo(time / 1000, 3);
    }
  });

  it("leaves short pauses, and all of them unless it is asked", () => {
    expect(traceAxis(100, [{ offset: 20, length: 40 }], true).folds).toEqual([]);
    expect(traceAxis(total, night, false).length).toBe(total);
    // Nothing but a pause.
    expect(traceAxis(10, [{ offset: 0, length: 10 }], true).length).toBe(10);
  });

  it("has round ticks on both sides of a fold and none in it", () => {
    const axis = traceAxis(total, night, true);
    expect(traceTicks(axis, 0, axis.length)).toEqual([0, 10_000, 20_000, 8 * HOUR + 30_000]);
  });
});

describe("traceTicks", () => {
  const ticks = (length: number, from = 0, to = length) =>
    traceTicks(traceAxis(length, [], false), from, to);

  it("counts by tens below a second and by sixties above", () => {
    expect(ticks(240)).toEqual([0, 50, 100, 150, 200]);
    expect(ticks(1000)).toEqual([0, 200, 400, 600, 800, 1000]);
    expect(ticks(60_000)).toEqual([0, 15_000, 30_000, 45_000, 60_000]);
    expect(ticks(4 * HOUR)).toEqual([0, 1, 2, 3, 4].map((hour) => hour * HOUR));
    expect(ticks(0.4)).toHaveLength(5);
    expect(ticks(0)).toEqual([]);
  });

  it("goes by what shows of the axis", () => {
    expect(ticks(1000, 100, 150)).toEqual([100, 110, 120, 130, 140, 150]);
  });
});

describe("traceTime", () => {
  it.each([
    [0, "0ms"],
    [0.008, "0.008ms"],
    [0.042, "0.04ms"],
    [0.42, "0.4ms"],
    [240.4, "240ms"],
    [999.6, "1s"],
    [1240, "1.24s"],
    [12_340, "12.3s"],
    [59_990, "1m"],
    [72_000, "1m 12s"],
    [2 * HOUR + 300_000, "2h 5m"],
  ])("writes %s ms as %s", (ms, text) => {
    expect(traceTime(ms, { locale: "en-US" })).toBe(text);
  });

  it.each([
    [240, 50, "240ms"],
    [12_250, 50, "12.25s"],
    [59_960, 20, "59.96s"],
    [59_960, 200, "1m"],
    [299_999.999, 200, "5m"],
    [300_200, 200, "5m 0.2s"],
    [300_000, 5000, "5m"],
    [HOUR + 15_000, 15_000, "1h 15s"],
    [HOUR + 90_000, 60_000, "1h 1m"],
    [26 * HOUR + 900_000, 900_000, "1d 2h 15m"],
  ])("writes %s ms so that it differs from one %s ms away", (ms, apart, text) => {
    expect(traceTime(ms, { apart, locale: "en-US" })).toBe(text);
  });

  it("keeps to one unit, and writes words", () => {
    expect(traceTime(1240, { unit: "ms", locale: "en-US" })).toBe("1,240ms");
    expect(traceTime(240, { unit: "s", locale: "en-US" })).toBe("0.24s");
    expect(traceTime(240, { long: true, locale: "en-US" })).toBe("240 milliseconds");
  });
});

const spans = [
  { id: "a", name: "a", start: 100, end: 200 },
  { id: "b", parentId: "a", name: "b", start: 110, end: 140 },
  { id: "c", parentId: "a", name: "c", start: 130, end: 160 },
  { id: "d", parentId: "c", name: "d", start: 120, end: 150 },
  { id: "e", parentId: "d", name: "e", start: 125, end: 130 },
  { id: "f", name: "f", start: 190, end: 210 },
];
const tree = buildTrace(spans);
const node = (id: string) => tree.byId.get(id) as TraceNode;

it("finds the stretches in which a span worked itself", () => {
  expect(ownStretches(node("a"))).toEqual([
    { offset: 0, length: 10 },
    { offset: 60, length: 40 },
  ]);
  expect(ownStretches(node("a"), 20)).toEqual([{ offset: 60, length: 40 }]);
  expect(ownStretches(node("b"))).toEqual([{ offset: 10, length: 30 }]);
  // A pause that is folded lies in what was left of it.
  expect(ownStretches(node("a"), 0, [{ offset: 70, length: 20 }])).toEqual([
    { offset: 0, length: 10 },
    { offset: 60, length: 10 },
    { offset: 90, length: 10 },
  ]);
});

it("says how much earlier a span said that it started, and not again for those below it", () => {
  expect(shiftOf(node("d"), tree.start)).toBe(10);
  expect(shiftOf(node("e"), tree.start)).toBe(0);
  expect(shiftOf(node("b"), tree.start)).toBe(0);
});

describe("traceRows", () => {
  const show = (rows: ReturnType<typeof traceRows>) =>
    rows.map(({ node, place, among, open, inside, match }) =>
      [node.id, `${place}/${among}`, open, inside, match].join(" "),
    );

  it("goes down the open ones and counts what is in the closed ones", () => {
    expect(show(traceRows(tree.roots, ({ id }) => id !== "c"))).toEqual([
      "a 1/2 true 0 true",
      "b 1/2  0 true",
      "c 2/2 false 2 true",
      "f 2/2  0 true",
    ]);
  });

  it("opens the way to what is looked for", () => {
    const rows = traceRows(
      tree.roots,
      () => false,
      ({ id }) => id === "d",
    );
    expect(show(rows)).toEqual(["a 1/1 true 0 false", "c 1/1 true 0 false", "d 1/1  0 true"]);
  });

  it("walks a trace that is ten thousand spans deep", () => {
    const deep = buildTrace(
      Array.from({ length: 10_000 }, (_, i) => ({
        id: `${i}`,
        parentId: i ? `${i - 1}` : null,
        name: "step",
        start: i,
        end: 10_000,
      })),
    );
    expect(traceRows(deep.roots, () => true)).toHaveLength(10_000);
    expect(traceRows(deep.roots, () => false)[0]?.inside).toBe(9999);
  });
});
