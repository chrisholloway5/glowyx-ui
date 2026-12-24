import { describe, expect, it } from "vitest";
import { BASE_HUE, brandAt, hueName, hueOf, stripColors } from "./lamp-color";

const hues = Array.from({ length: 360 }, (_, hue) => hue);

describe("the lamp's colours", () => {
  it("gives our own brand at the start, and a hex at every hue", () => {
    expect(brandAt(BASE_HUE)).toBe("#2351de");
    expect(hues.filter((hue) => !/^#[0-9a-f]{6}$/.test(brandAt(hue)))).toEqual([]);
  });

  // The page keeps the brand and works the hue out again. One that came back a degree lower would
  // hold the right arrow key where it is for ever.
  it("finds every hue again from its brand", () => {
    expect(hues.filter((hue) => hueOf(brandAt(hue)) !== hue)).toEqual([]);
  });

  it("puts a grey at the start", () => {
    expect(hueOf("#808080")).toBe(BASE_HUE);
  });

  it("names the hues", () => {
    expect([0, 11, 12, 249, 250, 271, 272, 344, 345, 359].map(hueName)).toEqual([
      "rose",
      "rose",
      "red",
      "sky",
      "cobalt",
      "cobalt",
      "indigo",
      "magenta",
      "pink",
      "pink",
    ]);
  });

  it("closes the strip's circle", () => {
    const strip = stripColors();
    expect(strip).toHaveLength(37);
    expect(strip.at(-1)).toBe(strip[0]);
  });
});
