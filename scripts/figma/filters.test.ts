import { describe, expect, it } from "vitest";
import { filterOf, tinted } from "./filters.ts";

describe("a filter", () => {
  it("is nothing where the sheet has none", () => {
    expect(filterOf("none")).toEqual({ tint: [], drops: [], blur: 0 });
    expect(filterOf("")).toEqual({ tint: [], drops: [], blur: 0 });
  });

  it("has shadows and a blur twice as wide as the sheet counts them", () => {
    const { drops, blur } = filterOf(
      "drop-shadow(oklab(0.5 0 0 / 0.55) 0px 0px 0.75px) drop-shadow(rgba(0, 0, 0, 0.2) 0px 2px 3px) blur(4px)",
    );
    expect(drops).toMatchObject([
      { x: 0, y: 0, blur: 1.5, colour: "oklab(0.5 0 0 / 0.55)" },
      { x: 0, y: 2, blur: 6, colour: "rgba(0, 0, 0, 0.2)" },
    ]);
    expect(blur).toBe(8);
  });

  it("changes colours one after another", () => {
    expect(filterOf("grayscale(1) brightness(50%)").tint).toEqual([
      ["grayscale", 1],
      ["brightness", 0.5],
    ]);
  });

  it("says when it does what Figma can't", () => {
    expect(filterOf('url("#a")').strange).toBe(true);
    expect(filterOf("hue-rotate(90deg)").strange).toBe(true);
    expect(filterOf("saturate(0.25)").strange).toBeUndefined();
  });
});

describe("a colour behind a filter", () => {
  const blue = [0.2, 0.4, 1, 0.5] as const;

  it("is grey, or less of itself", () => {
    const grey = 0.2126 * 0.2 + 0.7152 * 0.4 + 0.0722;
    for (const part of tinted(blue, [["grayscale", 1]]).slice(0, 3))
      expect(part).toBeCloseTo(grey, 3);
    expect(tinted(blue, [["grayscale", 1]])[3]).toBe(0.5);
    expect(tinted(blue, [["saturate", 1]])).toEqual(blue);
    const [r, , b] = tinted(blue, [["saturate", 0.5]]);
    expect(r).toBeGreaterThan(0.2);
    expect(b).toBeLessThan(1);
  });

  it("is darker, paler or the other way round, and never brighter than white", () => {
    expect(tinted(blue, [["brightness", 0.5]])).toEqual([0.1, 0.2, 0.5, 0.5]);
    expect(tinted(blue, [["brightness", 4]])).toEqual([0.8, 1, 1, 0.5]);
    expect(tinted(blue, [["contrast", 0.5]])).toEqual([0.35, 0.45, 0.75, 0.5]);
    expect(tinted(blue, [["invert", 1]])).toEqual([0.8, 0.6, 0, 0.5]);
    expect(tinted(blue, [["opacity", 0.5]])).toEqual([0.2, 0.4, 1, 0.25]);
  });
});
