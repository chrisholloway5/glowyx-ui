import { describe, expect, it } from "vitest";
import { parsePath } from "../icons/geometry.ts";
import { boundsOf, closeAll, dashed, moved, pathData } from "./shapes.ts";
import { checkPath } from "./stand-in/rules.ts";

const round = (value: object) =>
  JSON.parse(
    JSON.stringify(value, (_, x) => (typeof x === "number" ? Math.round(x * 100) / 100 + 0 : x)),
  );

describe("shapes for Figma", () => {
  it("are written in the letters and with the spaces that Figma reads", () => {
    for (const data of [
      "M2 2h4v4H2z",
      "M4 12a8 8 0 1 0 16 0",
      "M2 10q4-8 8 0t8 0",
      "m1 1 2 2M5 5l1-1",
    ]) {
      const written = pathData(parsePath(data));
      expect(() => checkPath("test", { data: written, windingRule: "NONZERO" })).not.toThrow();
    }
    expect(pathData(parsePath("M2 2h4v4H2z"))).toBe("M 2 2 L 6 2 L 6 6 L 2 6 Z");
  });

  it("reach as far as their curves, not as the points that bend them", () => {
    expect(round(boundsOf(parsePath("M0 0C0 10 10 10 10 0")))).toEqual({
      ...{ left: 0, top: 0, right: 10, bottom: 7.5 },
    });
    expect(round(boundsOf(parsePath("M4 12a8 8 0 1 0 16 0")))).toEqual({
      ...{ left: 4, top: 12, right: 20, bottom: 20 },
    });
  });

  it("are stretched with their arcs", () => {
    const wide = moved("M4 12a8 8 0 1 0 16 0", [2, 0, 0, 1, 0, 0]);
    expect(round(boundsOf(wide))).toEqual({ left: 8, top: 12, right: 40, bottom: 20 });
  });

  it("can be closed, as a browser does it for a fill", () => {
    expect(pathData(closeAll(parsePath("M0 0L4 0L4 4")))).toBe("M 0 0 L 4 0 L 4 4 Z");
  });
});

describe("a line in dashes", () => {
  const line = parsePath("M0 0L10 0L10 10");
  const parts = (pattern: number[], offset = 0) => {
    const cut = dashed(line, { pattern, offset });
    return cut?.map((one) => pathData([one]));
  };

  it("that is filled to a part is the part", () => {
    expect(parts([15, 100])).toEqual(["M 0 0 L 10 0 L 10 5"]);
    expect(parts([20, 20], 5)).toEqual(["M 0 0 L 10 0 L 10 5"]);
    expect(parts([5, 100], -8)).toEqual(["M 8 0 L 10 0 L 10 3"]);
  });

  it("is whole where one dash covers it, and nothing where a gap does", () => {
    expect(dashed(line, { pattern: [20, 20], offset: 0 })).toEqual(line);
    expect(parts([20, 20], 20)).toEqual([]);
  });

  it("stays a pattern where there are many and the first begins with the line", () => {
    expect(parts([1, 1])).toBeUndefined();
    expect(parts([1, 1], 0.5)).toHaveLength(11);
  });
});
