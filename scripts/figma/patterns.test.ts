import { describe, expect, it } from "vitest";
import { gradientOf, type Spot } from "./gradients.ts";
import { chequersOf, dotsOf, stripesOf, tilesOf, wedgesOf } from "./patterns.ts";
import { boundsOf, moved } from "./shapes.ts";

const stripes = (css: string, width: number, height: number) => {
  const gradient = gradientOf(css, width, height);
  return gradient && stripesOf(gradient, [width, height]);
};
/** How far each shape of a path reaches: left, top, right, bottom. */
const reaches = (data: string) =>
  moved(data, [1, 0, 0, 1, 0, 0]).map((subpath) => {
    const { left, top, right, bottom } = boundsOf([subpath]);
    return [left, top, right, bottom].map((x) => Math.round(x * 10) / 10);
  });

describe("the stripes of a gradient that begins again", () => {
  it("are a shape for each, cut off at the edges of the box", () => {
    const found = stripes(
      "repeating-linear-gradient(90deg, red 0px, red 2px, lime 2px, lime 6px)",
      ...([15, 10] as const),
    );
    expect(found?.map(({ colour }) => colour)).toEqual([0, 2]);
    expect(reaches(found?.[0]?.data ?? "")).toEqual([
      [0, 0, 2, 10],
      [6, 0, 8, 10],
      [12, 0, 14, 10],
    ]);
    expect(reaches(found?.[1]?.data ?? "")).toEqual([
      [2, 0, 6, 10],
      [8, 0, 12, 10],
      [14, 0, 15, 10],
    ]);
  });

  it("run aslant from corner to corner", () => {
    const [found] =
      stripes("repeating-linear-gradient(135deg, red 0px, red 1px, lime 1px, lime 5px)", 20, 20) ??
      [];
    const all = reaches(found?.data ?? "");
    // The way is as long as the diagonal, 28.3 pixels.
    expect(all).toHaveLength(6);
    expect(all[0]).toEqual([0, 0, 1.4, 1.4]);
  });

  it("aren't stripes when one colour turns into the next, or when there are too many", () => {
    expect(stripes("repeating-linear-gradient(90deg, red 0px, lime 6px)", 20, 20)).toBeUndefined();
    const fine = "repeating-linear-gradient(90deg, red 0px, red 1px, lime 1px, lime 2px)";
    expect(stripes(fine, 4000, 20)).toBeUndefined();
  });
});

describe("a small straight gradient that lies there again and again", () => {
  const tiles = (css: string, [wide, high]: Spot, room: Spot = [20, 10]) => {
    const gradient = gradientOf(css, wide, high);
    return gradient && tilesOf(gradient, [0, 0, wide, high], room);
  };
  it("is a shape for each stretch of a colour in each tile", () => {
    const dashes = "linear-gradient(90deg, lime 25%, red 25%, red 75%, lime 75%)";
    const found = tiles(dashes, [8, 10]);
    expect(found?.map(({ colour }) => colour)).toEqual([0, 1, 3]);
    expect(reaches(found?.[1]?.data ?? "")).toEqual([
      [2, 0, 6, 10],
      [10, 0, 14, 10],
      [18, 0, 20, 10],
    ]);
  });
  it("goes on through the tiles beside it where it doesn't change", () => {
    const lines = "linear-gradient(red 1px, lime 1px)";
    const [first] = tiles(lines, [5, 5]) ?? [];
    expect(reaches(first?.data ?? "")).toEqual([
      [0, 0, 20, 1],
      [0, 5, 20, 6],
    ]);
  });
  it("is nothing for shapes when its colours turn into one another, or when there are too many", () => {
    expect(tiles("linear-gradient(red, lime)", [5, 5])).toBeUndefined();
    expect(tiles("linear-gradient(red 1px, lime 1px)", [5, 5], [5, 4000])).toBeUndefined();
  });
});

describe("a cone of colours that lies there again and again", () => {
  const cones = (css: string, size: Spot, box: Spot) => {
    const gradient = gradientOf(css, ...size);
    return gradient && wedgesOf(gradient, [0, 0, ...size], box);
  };
  it("is a wedge in each tile, cut off at its sides", () => {
    const teeth =
      "conic-gradient(from -45deg at 50% 100%, red, lime 0deg, lime 90deg, red 90deg, red)";
    const found = cones(teeth, [10, 20], [20, 20]);
    expect(found).toHaveLength(2);
    expect(found?.find(({ colour }) => colour === 1)?.data).toBe(
      "M 0 0 L 10 0 L 10 15 L 5 20 L 0 15 Z M 10 0 L 20 0 L 20 15 L 15 20 L 10 15 Z",
    );
  });
  it("may have edges that are smoothed, but no colours that turn into one another", () => {
    const smooth = (degrees: number) =>
      `conic-gradient(red, lime ${degrees}deg, lime ${90 - degrees}deg, red 90deg)`;
    expect(cones(smooth(1), [10, 10], [20, 10])).toHaveLength(2);
    expect(cones(smooth(10), [10, 10], [20, 10])).toBeUndefined();
  });
});

describe("the dots of a small gradient that lies there again and again", () => {
  const dots = (css: string) => {
    const gradient = gradientOf(css, 5, 5);
    return gradient && dotsOf(gradient, [0, 0, 5, 5], [12, 10]);
  };
  it("are round dashes on lines", () => {
    const found = dots("radial-gradient(circle, red 1.25px, lime 1.5px)");
    expect(found).toMatchObject({ colour: 0, around: [1], weight: 2.75, dash: [0.01, 4.99] });
    expect(found?.cap).toBe("ROUND");
    // Three on each line: the last one is only just in the box.
    expect(reaches(found?.data ?? "")).toEqual([
      [2.5, 2.5, 12.5, 2.5],
      [2.5, 7.5, 12.5, 7.5],
    ]);
  });
  it("aren't dots when they are wider than high", () => {
    expect(dots("radial-gradient(2px 1px, red 90%, lime)")).toBeUndefined();
  });
});

describe("chequers", () => {
  it("are broad dashes that change places from line to line", () => {
    const css = "repeating-conic-gradient(red 0deg, red 25%, lime 0deg, lime 50%)";
    const found = chequersOf(css, [0, 0, 8, 8], [16, 8]);
    expect(found).toMatchObject({ colour: 0, around: [2], weight: 4, dash: [4, 4], cap: "NONE" });
    expect(reaches(found?.data ?? "")).toEqual([
      [4, 2, 16, 2],
      [0, 6, 16, 6],
    ]);
  });
  it("aren't there in another round of colours", () => {
    const [tile, size] = [[0, 0, 8, 8] as const, [16, 8] as const];
    expect(chequersOf("conic-gradient(red, lime)", tile, size)).toBeUndefined();
    const uneven = "repeating-conic-gradient(red 0deg, red 10%, lime 0deg, lime 50%)";
    expect(chequersOf(uneven, tile, size)).toBeUndefined();
  });
});
