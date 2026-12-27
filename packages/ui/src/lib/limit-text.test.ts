import { describe, expect, it } from "vitest";
import { limitText } from "./limit-text.js";

const plain = (options?: Intl.NumberFormatOptions) => new Intl.NumberFormat("en-US", options);
const percent = plain({ style: "percent" });

describe("limitText", () => {
  it.each([
    [0.99995, [0, 1], percent, "99.995%"],
    [1.0004, [0, 1], percent, "100.04%"],
    [0.004, [0, 1], percent, "0.4%"],
    [-0.0004, [0], percent, "-0.04%"],
    [-0.99996, [-1, 0], percent, "-99.996%"],
    // Right on one limit, and near another.
    [0.99996, [0.99996, 1], percent, "99.996%"],
    [249_600, [250_000], plain({ notation: "compact" }), "249.6K"],
    [99.96, [100], plain({ maximumSignificantDigits: 3 }), "99.96"],
    [99.96, [100], plain({ minimumFractionDigits: 1, maximumFractionDigits: 1 }), "99.96"],
  ] as const)("writes %d apart from the limits %j", (value, limits, number, text) => {
    expect(limitText(value, limits, number)).toBe(text);
  });

  it.each([
    [1, [0, 1], percent, "100%"],
    [0.72, [0, 1], percent, "72%"],
    // The noise of a computer's sum is no distance.
    [0.1 + 0.2, [0.3], plain(), "0.3"],
    // Nearer than six more digits tell.
    [1e-15, [0], plain(), "0"],
    [-0, [0], plain(), "0"],
    [5, [null, undefined, Number.NaN], plain(), "5"],
    // None is no zero.
    [0.004, [null], percent, "0%"],
  ] as const)(
    "leaves %d with the limits %j as the format writes it",
    (value, limits, number, text) => {
      expect(limitText(value, limits, number)).toBe(text);
    },
  );
});
