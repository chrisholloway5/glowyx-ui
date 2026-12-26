import { describe, expect, it } from "vitest";
import { lengthOf, wordsOf } from "./lengths.ts";

describe("a length of a sheet", () => {
  it.each([
    ["12px", 12],
    ["50%", 100],
    ["0", 0],
    ["calc(100% - 24px)", 176],
    ["min(100%, 24px)", 24],
    ["max(10%, calc(1px + 1%))", 20],
    ["clamp(8px, 50%, max(8px, 100% - 120px))", 80],
    ["calc(-1 * 0px - 4px)", undefined],
  ])("%s is so many pixels", (text, pixels) => {
    expect(lengthOf(text, 200)).toBe(pixels);
  });
  it("is unknown when the page would have to work it out", () => {
    for (const text of ["auto", "2em", "calc(50% * 2)", "clamp(1px, 2px)", "min(2px", ""])
      expect(lengthOf(text, 200)).toBeUndefined();
  });
  it("stands between spaces, but for those in brackets", () => {
    expect(wordsOf(" calc(100% - 2px)  50% ")).toEqual(["calc(100% - 2px)", "50%"]);
    expect(wordsOf("min(100%, calc(1px + 2%)) auto")).toEqual([
      "min(100%, calc(1px + 2%))",
      "auto",
    ]);
  });
});
