import { describe, expect, it } from "vitest";
import { multiplier, safeSeconds, seconds, within } from "./effect-numbers.js";

describe("multiplier", () => {
  it.each([
    [2, 2],
    [0.5, 0.5],
    [0, 1],
    [-1, 1],
    [Number.NaN, 1],
    [Number.POSITIVE_INFINITY, 1],
    [undefined, 1],
  ])("makes %s into %s", (value, expected) => {
    expect(multiplier(value)).toBe(expected);
  });
});

describe("within", () => {
  it.each([
    [500, 400],
    [-1, 0],
    [120, 120],
    [Number.NaN, 80],
    [Number.POSITIVE_INFINITY, 400],
    [Number.NEGATIVE_INFINITY, 0],
  ])("holds %s to %s, between 0 and 400 with 80 as the default", (value, expected) => {
    expect(within(value, 0, 400, 80)).toBe(expected);
  });
});

describe("safeSeconds", () => {
  it.each([
    [0.3, 0.3],
    [0, 0],
    [-1, 0],
    [Number.NaN, 0],
    [Number.POSITIVE_INFINITY, 0],
  ])("makes %s into %s", (value, expected) => {
    expect(safeSeconds(value)).toBe(expected);
  });
});

describe("seconds", () => {
  it.each([
    [20 / 1.5, "13.3333s"],
    [13.5, "13.5s"],
    [0, "0s"],
    [-2, "0s"],
    [Number.NaN, "0s"],
    [0.0000001, "0s"],
  ])("writes %s as %s", (value, expected) => {
    expect(seconds(value)).toBe(expected);
  });
});
