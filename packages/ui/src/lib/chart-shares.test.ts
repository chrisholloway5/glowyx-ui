import { describe, expect, it } from "vitest";
import { isPart, mergeShares, OTHER_SHARE, type ShareRow, shareColors } from "./chart-shares.js";

const rowsOf = (...values: (number | null)[]): ShareRow[] =>
  values.map((value, id) => ({ id, key: `k${id}`, label: `Row ${id}`, value }));

describe("mergeShares", () => {
  it("keeps the largest where they are, and adds up the rest without a key", () => {
    expect(
      mergeShares(rowsOf(5, 1, 9, null, 2), 2, "Other").map(({ id, value }) => [id, value]),
    ).toEqual([
      [0, 5],
      [2, 9],
      [3, null],
      [OTHER_SHARE, 3],
    ]);
    expect(mergeShares(rowsOf(5, 1, 2), 1, "Other").at(-1)).toMatchObject({
      key: null,
      label: "Other",
    });
  });

  it("leaves rows alone that have room, and a single one its name", () => {
    const rows = rowsOf(5, 0, null, -3);
    expect(mergeShares(rows, 1, "Other")).toBe(rows);
    expect(mergeShares(rowsOf(5, 1, 9), 2, "Other").at(-1)).toMatchObject({ label: "Row 1" });
  });
});

describe("shareColors", () => {
  it("gives a row its own colour, or the next of a short list", () => {
    const drawn = rowsOf(0, 4, 5).filter(isPart);
    expect(shareColors(drawn, 3, ["a", "b", "c"], 5)).toEqual(["b", "c"]);
    expect(shareColors(drawn, 3, ["a", "b"], 5)).toEqual(["a", "b"]);
    // The last one would meet the first in the same colour.
    expect(shareColors(rowsOf(1, 1, 1), 3, ["a", "b"], 5)).toEqual(["a", "b", "b"]);
  });
});
