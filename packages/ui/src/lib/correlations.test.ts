import { describe, expect, it } from "vitest";
import { correlations, strengthOrder } from "./correlations.js";

const rows = [
  { x: 10, y: 8.04, falls: -1, curve: 1, flat: 5 },
  { x: 8, y: 6.95, falls: 0, curve: 4, flat: 5 },
  { x: 13, y: 7.58, falls: -3, curve: 0.1, flat: 5 },
  { x: 9, y: 8.81, falls: -0.5, curve: 2, flat: 5 },
  { x: 11, y: 8.33, falls: -2, curve: 0.5, flat: 5 },
  { x: 14, y: 9.96, falls: -4, curve: 0.01, flat: 5 },
  { x: 6, y: 7.24, falls: 1, curve: 900, flat: 5 },
  { x: 4, y: 4.26, falls: 3, curve: 5000, flat: 5 },
  { x: 12, y: 10.84, falls: -2.5, curve: 0.2, flat: 5 },
  { x: 7, y: 4.82, falls: 0.5, curve: 60, flat: 5 },
  { x: 5, y: 5.68, falls: 2, curve: 1000, flat: 5 },
];

describe("correlations", () => {
  it("matches known results", () => {
    // The first of Anscombe's four sets: 0.81642, and 0.81818 by ranks.
    expect(correlations(rows, ["x", "y"]).matrix[0]?.[1]).toBeCloseTo(0.81642, 5);
    expect(correlations(rows, ["x", "y"], { method: "spearman" }).matrix[0]?.[1]).toBeCloseTo(
      0.81818,
      5,
    );
  });

  it("takes ranks for what falls, but not in a line", () => {
    const { matrix } = correlations(rows, ["x", "curve"], { method: "spearman" });
    expect(matrix[1]?.[0]).toBe(-1);
    expect(correlations(rows, ["x", "curve"]).matrix[1]?.[0]).toBeGreaterThan(-0.8);
  });

  it("shares ranks among equal values", () => {
    const tied = [1, 2, 2, 3].map((a, i) => ({ a, b: [1, 3, 2, 4][i] as number }));
    expect(correlations(tied, ["a", "b"], { method: "spearman" }).matrix[0]?.[1]).toBeCloseTo(
      0.94868,
      5,
    );
  });

  it("gives null for a measure that never changes", () => {
    const { matrix } = correlations(rows, ["x", "flat"]);
    expect(matrix).toEqual([
      [1, null],
      [null, null],
    ]);
    const tenths = [0.1, 0.1, 0.1].map((a, b) => ({ a, b }));
    expect(correlations(tenths, ["a", "b"]).matrix[0]?.[1]).toBeNull();
  });

  it("uses only the rows with both values, and needs three", () => {
    const gaps = [
      { a: 1, b: 2, c: null },
      { a: 2, b: null, c: 1 },
      { a: 3, b: 6, c: 2 },
      { a: 4, b: 8, c: Number.NaN },
    ];
    const { matrix, counts } = correlations(gaps, [
      { key: "a", label: "First" },
      { key: "b", label: "Second" },
      { key: "c", label: "Third" },
    ]);
    expect(counts).toEqual([
      [4, 3, 2],
      [3, 3, 1],
      [2, 1, 2],
    ]);
    expect(matrix[0]?.[1]).toBeCloseTo(1, 12);
    expect(matrix[0]?.[2]).toBeNull();
  });

  it("stays between -1 and 1 with very large and very close values", () => {
    const large = [1e200, 3e200, 2e200].map((a) => ({ a, b: -a, c: a / 3 }));
    const { matrix } = correlations(large, ["a", "b", "c"]);
    expect(matrix[0]).toEqual([1, -1, 1]);
  });

  it("tells chance from more only when asked", () => {
    expect(correlations(rows, ["x", "y"])).not.toHaveProperty("significant");
    expect(correlations(rows, ["x", "y"], { test: true }).significant?.[0]?.[1]).toBe(true);
    const three = [1, 2, 4].map((a, i) => ({ a, b: i }));
    expect(correlations(three, ["a", "b"], { test: true }).significant?.[0]?.[1]).toBe(false);
  });

  it("answers no rows with no numbers", () => {
    expect(correlations([] as typeof rows, ["x", "y"]).matrix).toEqual([
      [null, null],
      [null, null],
    ]);
  });
});

describe("strengthOrder", () => {
  const order = (matrix: (number | null)[][]) =>
    strengthOrder(matrix.length, (i, j) => matrix[i]?.[j] ?? null);

  it("puts related measures side by side, those that go against each other too", () => {
    expect(
      order([
        [1, 0.1, -0.9, 0.2],
        [0.1, 1, 0.3, 0.8],
        [-0.9, 0.3, 1, 0],
        [0.2, 0.8, 0, 1],
      ]),
    ).toEqual([0, 2, 1, 3]);
  });

  it("keeps the data's order between equals, and without any tie", () => {
    const even = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => (i === j ? 1 : 0.5)));
    expect(order(even)).toEqual([0, 1, 2, 3]);
    expect(order(even)).toEqual(order(even));
    expect(
      order([
        [1, null],
        [null, 1],
      ]),
    ).toEqual([0, 1]);
    expect(order([[1]])).toEqual([0]);
    expect(order([])).toEqual([]);
  });
});
