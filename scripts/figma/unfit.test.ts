import { describe, expect, it } from "vitest";
import { missing, unfit, wholeLeft } from "./unfit.ts";

const look = (overflow: string, size = "md") => ({ values: { overflow, size } });
const masked = (overflow: string, size = "md") => ({ ...look(overflow, size), why: ["a mask"] });

it("is only what Figma has nothing for", () => {
  expect(unfit(["a canvas", "a border in several colours", "a filter", "a filter"])).toEqual([
    "a canvas",
    "a filter",
  ]);
});

describe("a component with looks that can't be shown", () => {
  const usual = { overflow: "wrap", size: "md" };

  it("is there without them, and says which are missing", () => {
    const shown = [look("wrap"), look("menu")];
    const left = [masked("scroll")];
    expect(wholeLeft(left, shown, usual)).toBeUndefined();
    expect(missing(left, shown)).toBe("Without overflow scroll: Figma has nothing for a mask.");
  });

  it("counts them when no value is missing as a whole", () => {
    const shown = [look("wrap"), look("wrap", "sm"), look("scroll")];
    expect(missing([masked("scroll", "sm")], shown)).toMatch(/^Without one combination: /);
  });

  it("isn't there when its first look or most of them can't be shown", () => {
    expect(wholeLeft([masked("wrap")], [look("menu"), look("scroll")], usual)).toBe("a mask");
    expect(wholeLeft([masked("menu"), masked("scroll")], [look("wrap")], usual)).toBe("a mask");
  });
});

it("says nothing of a component that is there as a whole", () => {
  expect(wholeLeft([], [look("wrap")], undefined)).toBeUndefined();
  expect(missing([], [look("wrap")])).toBeUndefined();
});
