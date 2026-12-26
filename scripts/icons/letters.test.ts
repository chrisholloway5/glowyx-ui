import { describe, expect, it } from "vitest";
import { limits } from "./check.ts";
import { drawing } from "./drawing.ts";
import { flatten, type Subpath } from "./geometry.ts";
import { letterSigns, letters } from "./letters.ts";
import { difference, type Print, printOf } from "./pictures.ts";
import { art } from "./styles.ts";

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

  it("have a larger size for one sign or two, which stands in the very middle when it is alone", () => {
    for (const char of letterSigns) {
      if (!/[A-PR-Z0-9]/.test(char)) continue;
      const { x, y } = boxOf(letters(char, 12, 8.25, 7.5));
      expect((x[0] + x[1]) / 2, char).toBeCloseTo(12, 0);
      expect(y[0], char).toBeCloseTo(8.25, 0);
      expect(y[1], char).toBeCloseTo(15.75, 0);
    }
    expect(boxOf(letters("H", 12, 8.25, 7.5)).x).toEqual([9.75, 14.25]);
    // Two signs keep to the pixels, as a word does.
    expect(boxOf(letters("10", 12, 8.25, 7.5)).x).toEqual([8.25, 17.25]);
  });

  it("have level lines on the pixels in the larger size too", () => {
    for (const char of "ABEFGHPRS45689") {
      const levels = letters(char, 12, 8.25, 7.5)
        .flatMap(({ segments }) => segments)
        .filter(({ kind, from, to }) => kind === "line" && from[1] === to[1]);
      for (const { from } of levels)
        expect((from[1] - 0.75) / 1.5, char).toSatisfy(Number.isInteger);
    }
  });

  it("look different from each other, which check.ts trusts", async () => {
    const chars = [...letterSigns].filter((char) => /[A-Z0-9]/.test(char));
    for (const height of [6, 7.5]) {
      const prints = await Promise.all(
        chars.map((char) => {
          const { shapes } = make({ role: "line", letters: [char, 12, 8.25, height] });
          return printOf(art({ shapes }, "outline"));
        }),
      );
      const alike = chars.flatMap((char, one) =>
        chars
          .slice(0, one)
          .filter(
            (_, two) => difference(prints[one] as Print, prints[two] as Print) < limits.double,
          )
          .map((other) => other + char),
      );
      // A word says by itself which of the two it is. Alone, the letter is round.
      expect(alike).toEqual(height === 6 ? ["0O"] : []);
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
    expect(problem(["A", 12, 8.25, 9])).toContain("6 high, or 7.5");
    expect(problem(["A", 12, 8.25, 7.5])).toBeUndefined();
    expect(problem(["PDF", 12, 14.25], "dot")).toContain("lines");
  });
});
