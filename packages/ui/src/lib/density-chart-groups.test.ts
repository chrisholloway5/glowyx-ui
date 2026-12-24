import { describe, expect, it } from "vitest";
import {
  axisPlaces,
  describeGroup,
  groupFacts,
  levelAt,
  measuredFormat,
  shapeOf,
  sharedBandwidth,
  shareWithin,
  tellGroups,
  valueGroups,
} from "./density-chart-groups.js";

const group = (values: number[], name = "") => ({ name, values });
const upTo = (count: number, start = 1) => Array.from({ length: count }, (_, i) => start + i);

describe("valueGroups", () => {
  const rows = [
    { team: "B", hours: 3 },
    { team: "A", hours: 9 },
    { team: "B", hours: 1 },
    { team: "B", hours: null },
    { team: "A", hours: -2 },
  ];

  it("gathers rows in any order, without what isn't a number", () => {
    expect(valueGroups(rows, "hours", "team")).toEqual([
      { name: "B", values: [1, 3] },
      { name: "A", values: [-2, 9] },
    ]);
    expect(valueGroups(rows, "hours")).toEqual([{ name: "", values: [-2, 1, 3, 9] }]);
  });

  it("keeps to the names that are asked for, and to the limits", () => {
    expect(valueGroups(rows, "hours", "team", { names: ["A", "C"], min: 0 })).toEqual([
      { name: "A", values: [9] },
      { name: "C", values: [] },
    ]);
  });
});

describe("shapeOf", () => {
  it("wants ten values that differ for a curve", () => {
    expect(shapeOf(group(upTo(9)))).toBe("ticks");
    expect(shapeOf(group(upTo(10)))).toBe("curve");
    expect(shapeOf(group(new Array(12).fill(4)))).toBe("line");
  });
});

describe("sharedBandwidth", () => {
  it("doesn't grow with the distance between two groups of one shape", () => {
    const near = sharedBandwidth([group(upTo(20)), group(upTo(20))]) as number;
    const far = sharedBandwidth([group(upTo(20)), group(upTo(20, 1000))]) as number;
    expect(far).toBeCloseTo(near, 9);
    // About the same as one of them has by itself.
    expect(near / (sharedBandwidth([group(upTo(20))]) as number)).toBeCloseTo(1, 1);
  });

  it("is none where nothing has a curve", () => {
    expect(sharedBandwidth([group(upTo(4)), group(new Array(12).fill(4))])).toBeUndefined();
  });
});

describe("shareWithin", () => {
  it("counts exactly, with the ends", () => {
    const values = group([1, 2, 2, 5]);
    expect(shareWithin(values, 0)).toBe(0);
    expect(shareWithin(values, 2)).toBe(0.75);
    expect(shareWithin(values, 5)).toBe(1);
    expect(shareWithin(values, 5, 2)).toBe(0.75);
    expect(shareWithin(group([]), 5)).toBe(0);
  });
});

describe("axisPlaces", () => {
  it("gives round places with room for the curves", () => {
    const places = axisPlaces([group([200, 400])], 10);
    expect(places[0]).toBeLessThanOrEqual(170);
    expect(places.at(-1)).toBeGreaterThanOrEqual(430);
    expect(places.every((place) => Number.isInteger(place / 2.5))).toBe(true);
    expect(places.length).toBeGreaterThan(40);
    expect(places.length).toBeLessThan(104);
  });

  it("ends at a limit", () => {
    const places = axisPlaces([group([1, 90])], 10, { min: 0, max: 100 });
    expect([places[0], places.at(-1)]).toEqual([0, 100]);
  });

  it("has room beside one value, and nothing without any", () => {
    expect(axisPlaces([group([5])], undefined)[0]).toBeLessThan(5);
    expect(axisPlaces([group([])], undefined)).toEqual([]);
  });
});

describe("words", () => {
  it("reads a curve between its points", () => {
    const curve = [
      { x: 0, y: 0 },
      { x: 10, y: 4 },
    ];
    expect([levelAt(curve, 5), levelAt(curve, 10), levelAt(curve, 11), levelAt(curve, -1)]).toEqual(
      [2, 4, 0, 0],
    );
  });

  it("writes one digit more than the values have", () => {
    expect(measuredFormat([1, 2, 5], "en-US").format(8 / 3)).toBe("2.7");
    expect(measuredFormat([1.5, 2], "en-US").format(8 / 3)).toBe("2.67");
    const money = { style: "currency", currency: "USD" } as const;
    expect(measuredFormat([1, 2], "en-US", money).format(1.5)).toBe("$1.50");
  });

  it("tells a group in a sentence", () => {
    const write = (value: number) => `${value} ms`;
    const facts = groupFacts("A", group([1, 2, 3, 4, 5]), write, "en-US");
    expect(facts && describeGroup(facts)).toBe(
      "A: 5 values from 1 ms to 5 ms, median 3 ms, middle half 2 ms to 4 ms.",
    );
    const one = groupFacts("", group([7]), write, "en-US");
    expect(one && describeGroup(one)).toBe("1 value, 7 ms.");
    expect(groupFacts("A", group([]), write, "en-US")).toBeNull();
    const many = new Array(9).fill(one);
    expect(tellGroups([null, ...many], () => "x")).toBe("x x x x x 4 more series.");
    expect(tellGroups(many.slice(3), () => "x")).toBe("x x x x x x");
  });
});
