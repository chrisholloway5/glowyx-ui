import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { bestIn, isSameRow } from "./product-compare-rows.js";

const ids = ["a", "b", "c"];
const row = (a: unknown, b: unknown, c: unknown) => ({
  label: "Row",
  values: { a, b, c } as Record<string, string>,
});

describe("isSameRow", () => {
  it.each([
    ["equal texts", row("USB-C", " USB-C ", "USB-C"), true],
    ["equal numbers", row(24, 24, 24), true],
    ["a number and its text", row(24, "24", 24), false],
    ["yes and no", row(true, false, true), false],
    ["one that isn't known", row("USB-C", null, "USB-C"), false],
    ["no and not known", row(false, null, false), false],
    ["none that is known", row(null, undefined, ""), true],
    ["a number that couldn't be worked out", row(Number.NaN, null, ""), true],
    ["elements", row(createElement("i"), createElement("i"), createElement("i")), false],
  ])("knows %s", (_, given, same) => {
    expect(isSameRow(given, ids)).toBe(same);
  });

  it("only looks at the products that are compared", () => {
    expect(isSameRow(row(1, 2, 1), ["a", "c"])).toBe(true);
  });

  it("believes what the row says of itself", () => {
    const elements = row(createElement("i"), createElement("i"), createElement("i"));
    expect(isSameRow({ ...elements, same: true }, ids)).toBe(true);
    expect(isSameRow({ ...row(1, 1, 1), same: false }, ids)).toBe(false);
  });
});

describe("bestIn", () => {
  const best = (values: ReturnType<typeof row>, better?: "high" | "low") => [
    ...bestIn({ ...values, better }, ids),
  ];

  it("finds the highest and the lowest, below zero too", () => {
    expect(best(row(1, 3, 2), "high")).toEqual(["b"]);
    expect(best(row(-1, 3, -5), "low")).toEqual(["c"]);
  });

  it("marks all that share the best", () => {
    expect(best(row(3, 3, 2), "high")).toEqual(["a", "b"]);
  });

  it("marks none when it isn't asked, when all are equal, or when one isn't known", () => {
    expect(best(row(1, 3, 2))).toEqual([]);
    expect(best(row(3, 3, 3), "high")).toEqual([]);
    expect(best(row(3, null, 2), "high")).toEqual([]);
    expect(best(row(3, "4", 2), "high")).toEqual([]);
    expect(best(row(3, Number.NaN, 2), "high")).toEqual([]);
  });
});
