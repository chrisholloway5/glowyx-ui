import { describe, expect, it } from "vitest";
import { drawing } from "./drawing.ts";
import { flatten, type Subpath } from "./geometry.ts";
import { letterSigns, letters } from "./letters.ts";

const about = { id: "x", title: "X", category: "files", tags: ["one", "two", "three", "four"] };
const make = (...shapes: unknown[]) => drawing({ ...about, shapes }, "x");

/** The box around the middles of the lines. */
function boxOf(subpaths: Subpath[]) {
  const points = subpaths.flatMap((subpath) => flatten(subpath));
  const span = (axis: 0 | 1) => {
    const values = points.map((point) => point[axis]);
    return [Math.min(...values), Math.max(...values)] as const;
  };
  return { x: span(0), y: span(1) };
}

describe("small letters", () => {
  it("stand near the middle, their upright lines on the pixels of the smallest size", () => {
    for (const word of ["PDF", "mp3", "JS", "i", "WAV", "1:1"]) {
      const drawn = letters(word, 12, 14.25);
      const uprights = drawn
        .flatMap(({ segments }) => segments)
        .filter(({ kind, from, to }) => kind === "line" && from[0] === to[0]);
      expect(uprights.length, word).toBeGreaterThan(0);
      for (const { from } of uprights)
        expect((from[0] - 0.75) / 1.5, word).toSatisfy(Number.isInteger);
      const [left = 0, right = 0] = boxOf(drawn).x;
      expect(Math.abs((left + right) / 2 - 12), word).toBeLessThanOrEqual(0.75);
    }
  });

  it("are all as high as each other, but for the marks between them", () => {
    for (const char of letterSigns) {
      if (!/[A-PR-Z0-9/]/.test(char)) continue;
      const [top, bottom] = boxOf(letters(char, 12, 0)).y;
      expect(top, char).toBeCloseTo(0, 0);
      expect(bottom, char).toBeCloseTo(6, 0);
    }
  });

  it("are a kind of geometry, and lines that stay fine", () => {
    const one = make({ role: "line", letters: ["PDF", 12, 14.25] });
    expect(one.problems).toEqual([]);
    expect(one.shapes).toHaveLength(1);
    expect(one.shapes[0]).toMatchObject({ role: "line", fine: true });
    expect(one.shapes[0]?.subpaths).toEqual(letters("PDF", 12, 14.25));
  });

  it("say which sign isn't there, and where they may stand", () => {
    const problem = (value: unknown, role = "line") => make({ role, letters: value }).problems[0];
    expect(problem(["C#", 12, 14.25])).toContain('there is no small "#"');
    expect(problem(["PDF", 12, 14.3])).toContain("14.3 is off the grid");
    expect(problem(["PDF"])).toContain("letters needs a word, x and y");
    expect(problem(["PDF", 12, 14.25], "dot")).toContain("lines");
  });
});
