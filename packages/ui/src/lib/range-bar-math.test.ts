import { describe, expect, it } from "vitest";
import { paddedEnds, rangeWords, readRanges, sortedRows, spanOf } from "./range-bar-math.js";

const fields = [{ low: "from", high: "to", marker: { key: "mid" } }];

describe("readRanges", () => {
  it("swaps ends that are the wrong way round, and keeps the one that is there", () => {
    const [range] = readRanges(
      [{ from: 5, to: 2, mid: 3 }, { from: 1, to: null, mid: null }, {}],
      fields,
      false,
      "UTC",
    );
    expect(range).toEqual({ low: [2, 1, null], high: [5, null, null], marker: [3, null, null] });
    expect([0, 1, 2].map((row) => range && spanOf(range, row))).toEqual([3, null, null]);
  });

  it("reads times", () => {
    const [range] = readRanges(
      [{ from: "1970-01-01T23:00", to: "1970-01-02T01:00" }],
      [{ low: "from", high: "to" }],
      true,
      "UTC",
    );
    expect(range && spanOf(range, 0)).toBe(7_200_000);
  });
});

it("sorts by either end or by the length, with missing ones last and equals as they were", () => {
  const range = { low: [3, 1, null, 1], high: [4, 9, 5, 2], marker: [] };
  expect(sortedRows(range, 4, "none")).toEqual([0, 1, 2, 3]);
  expect(sortedRows(range, 4, "low")).toEqual([1, 3, 0, 2]);
  expect(sortedRows(range, 4, "high")).toEqual([1, 2, 0, 3]);
  expect(sortedRows(range, 4, "span")).toEqual([1, 0, 3, 2]);
  expect(sortedRows(undefined, 2, "span")).toEqual([0, 1]);
});

describe("paddedEnds", () => {
  it("leaves air for numbers, but not past zero", () => {
    expect(paddedEnds([10, null, 110], "linear", "UTC")).toEqual([0, 122]);
    expect(paddedEnds([-100, 0], "linear", "UTC")).toEqual([-112, 0]);
    expect(paddedEnds([5, 5], "linear", "UTC")).toEqual([]);
    expect(paddedEnds([], "linear", "UTC")).toEqual([]);
    expect(paddedEnds([1, 1000], "log", "UTC")).toEqual([]);
  });

  it("leaves whole hours or days for times", () => {
    const hour = 3_600_000;
    expect(paddedEnds([0, 20.5 * hour], "time", "UTC")).toEqual([-3 * hour, 23.5 * hour]);
    expect(paddedEnds([0, 240 * hour], "time", "UTC")).toEqual([-48 * hour, 288 * hour]);
  });
});

describe("rangeWords", () => {
  it("writes numbers with the digits they need", () => {
    const words = rangeWords([0.001, 0.004], [0.003], {
      times: false,
      timeZone: "UTC",
      locale: "en-US",
    });
    expect([words.write(0.001), words.short(0.004), words.length(0.003)]).toEqual([
      "0.001",
      "0.004",
      "0.003",
    ]);
  });

  it("writes how long times are apart in a unit that suits them", () => {
    const hour = 3_600_000;
    const words = rangeWords([0, 1.5 * hour], [], {
      times: true,
      timeZone: "UTC",
      locale: "en-US",
    });
    expect(words.write(1.5 * hour)).toMatch(/Jan 1, 1970, 1:30 AM/);
    expect(words.short(1.5 * hour)).toBe("1:30 AM");
    expect([hour / 2, hour, 8.5 * hour, 72 * hour].map(words.length)).toEqual([
      "30 minutes",
      "1 hour",
      "8.5 hours",
      "3 days",
    ]);
  });
});
