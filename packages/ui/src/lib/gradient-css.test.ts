import { describe, expect, it } from "vitest";
import { convertColor, parseColor } from "./color-math.js";
import { colorAt, formatGradient, type Gradient, parseGradient } from "./gradient-css.js";

const placesOf = (css: string) =>
  parseGradient(css)?.stops.map(({ at }) => Number(at.toFixed(3))) ?? null;
const rgb = (css: string) => {
  const color = parseColor(css);
  if (!color) throw new Error(`${css} is no colour`);
  const { r, g, b, alpha } = convertColor(color, "rgb");
  return [Math.round(r), Math.round(g), Math.round(b), Number(alpha.toFixed(2))];
};
const apart = (a: number[], b: number[]) =>
  Math.max(...a.map((channel, i) => Math.abs(channel - (b[i] ?? 0))));
const gradient = (stops: [string, number][], more: Partial<Gradient> = {}): Gradient => ({
  kind: "linear",
  angle: 90,
  stops: stops.map(([color, at], i) => ({ id: `s${i}`, color, at })),
  ...more,
});

describe("parseGradient", () => {
  it("reads the three kinds, with their angle and space", () => {
    expect(parseGradient("linear-gradient(45deg in oklch, #f00, rgb(0, 0, 255) 80%)")).toEqual({
      kind: "linear",
      angle: 45,
      space: "oklch",
      stops: [
        { id: "1", color: "#f00", at: 0 },
        { id: "2", color: "rgb(0, 0, 255)", at: 80 },
      ],
    });
    expect(parseGradient("radial-gradient(at center, red, blue)")).toMatchObject({
      kind: "radial",
      angle: 0,
    });
    expect(parseGradient("radial-gradient(circle in oklab, red, blue)")).toMatchObject({
      shape: "circle",
      space: "oklab",
    });
    expect(parseGradient("conic-gradient(from 90deg at 50% 50%, red, blue)")).toMatchObject({
      kind: "conic",
      angle: 90,
    });
  });

  it.each([
    ["red, blue", 180],
    ["0.25turn, red, blue", 90],
    ["3.14159265rad, red, blue", 180],
    ["50grad, red, blue", 45],
    ["-90deg, red, blue", 270],
    ["0, red, blue", 0],
    ["to right, red, blue", 90],
    ["to top left, red, blue", 315],
    ["to left top, red, blue", 315],
    ["in oklch to bottom right, red, blue", 135],
    ["in oklch shorter hue, red, blue", 180],
    ["TO  Right , Red,\n Blue", 90],
  ])("reads the direction of (%s)", (inside, angle) => {
    expect(parseGradient(`linear-gradient(${inside})`)?.angle).toBeCloseTo(angle, 4);
  });

  it("works out the missing places as browsers do", () => {
    expect(placesOf("linear-gradient(red, lime, blue)")).toEqual([0, 50, 100]);
    expect(placesOf("linear-gradient(red 20%, lime, teal, blue 80%)")).toEqual([20, 40, 60, 80]);
    expect(placesOf("linear-gradient(red, lime 60%, teal, blue)")).toEqual([0, 60, 80, 100]);
    // None stands before an earlier one, and the open ones look at the result.
    expect(placesOf("linear-gradient(red 60%, lime, teal 20%, blue)")).toEqual([60, 60, 60, 100]);
    expect(placesOf("linear-gradient(red -20%, blue 120%)")).toEqual([-20, 120]);
    expect(placesOf("linear-gradient(red 10% 30%, blue 70%)")).toEqual([10, 30, 70]);
    expect(placesOf("conic-gradient(red 90deg, blue 0.5turn 100%)")).toEqual([25, 50, 100]);
  });

  it("says what the colours are mixed in where the text doesn't", () => {
    const spaceOf = (css: string) => parseGradient(css)?.space;
    expect(spaceOf("linear-gradient(#f00, hsl(120 50% 50%), rebeccapurple)")).toBe("srgb");
    expect(spaceOf("linear-gradient(red, oklch(0.7 0.1 200))")).toBe("oklab");
    expect(spaceOf("linear-gradient(in srgb, red, oklch(0.7 0.1 200))")).toBe("srgb");
  });

  it.each([
    "",
    "red",
    "none",
    "linear-gradient()",
    "linear-gradient(red)",
    "linear-gradient(, red, blue)",
    "linear-gradient(red, blue,)",
    "linear-gradient(red, blue",
    "linear-gradient(red, nocolour)",
    "linear-gradient(red, var(--primary))",
    "linear-gradient(red, currentcolor)",
    "linear-gradient(f00, 00f)",
    "linear-gradient(red, 30%, blue)",
    "linear-gradient(red 10px, blue)",
    "linear-gradient(red 90deg, blue)",
    "linear-gradient(red 1% 2% 3%, blue)",
    "linear-gradient(red, 70% blue)",
    "linear-gradient(45, red, blue)",
    "linear-gradient(to middle, red, blue)",
    "linear-gradient(in hsl, red, blue)",
    "linear-gradient(in oklch longer hue, red, blue)",
    "linear-gradient(oklch(0.7 none 200), blue)",
    "repeating-linear-gradient(red, blue 10%)",
    "-webkit-linear-gradient(red, blue)",
    "radial-gradient(circle at top, red, blue)",
    "radial-gradient(closest-side, red, blue)",
    "conic-gradient(at 20% 50%, red, blue)",
    "linear-gradient(red, blue), linear-gradient(lime, teal)",
    "linear-gradient(red, blue), url(a.png)",
    "url(a.png)",
  ])("gives null for %s", (css) => {
    expect(parseGradient(css)).toBeNull();
  });
});

describe("formatGradient", () => {
  it("writes what the browser reads, and no more than that", () => {
    const stops: [string, number][] = [
      ["#ff0000", 0],
      ["#0000ff", 100],
    ];
    expect(formatGradient(gradient(stops))).toBe(
      "linear-gradient(90deg in oklch, #ff0000 0%, #0000ff 100%)",
    );
    expect(formatGradient(gradient(stops, { space: "srgb" }))).toBe(
      "linear-gradient(90deg, #ff0000 0%, #0000ff 100%)",
    );
    expect(formatGradient(gradient(stops, { kind: "radial" }))).toBe(
      "radial-gradient(in oklch, #ff0000 0%, #0000ff 100%)",
    );
    expect(
      formatGradient(gradient(stops, { kind: "radial", shape: "circle", space: "srgb" })),
    ).toBe("radial-gradient(circle, #ff0000 0%, #0000ff 100%)");
    expect(formatGradient(gradient(stops, { kind: "conic", angle: 0, space: "srgb" }))).toBe(
      "conic-gradient(#ff0000 0%, #0000ff 100%)",
    );
    expect(formatGradient(gradient(stops, { kind: "conic", angle: 33.33333 }))).toBe(
      "conic-gradient(from 33.3333deg in oklch, #ff0000 0%, #0000ff 100%)",
    );
    // Without a word, CSS would mix this one in OKLAB.
    expect(
      formatGradient(gradient([["oklch(0.7 0.1 200)", 0], ...stops], { space: "srgb" })),
    ).toMatch(/^linear-gradient\(90deg in srgb,/);
  });

  it("puts stops in their order, and keeps that of stops at one place", () => {
    const css = formatGradient(
      gradient([
        ["blue", 50],
        ["lime", 100],
        ["red", 0],
        ["gold", 50],
      ]),
    );
    expect(css).toBe("linear-gradient(90deg in oklch, red 0%, blue 50%, gold 50%, lime 100%)");
  });

  it("copes with one stop and with none", () => {
    expect(formatGradient(gradient([]))).toBe("none");
    expect(formatGradient(gradient([["red", 40]], { space: "srgb" }))).toBe(
      "linear-gradient(90deg, red 40%, red 40%)",
    );
  });

  it("mixes steps in advance for browsers that can't", () => {
    const blueToYellow = gradient([
      ["#5b6ab0", 0],
      ["#b0a570", 100],
    ]);
    const css = formatGradient(blueToYellow, { fallback: true });
    expect(css).not.toContain("oklch");
    const read = parseGradient(css) as Gradient;
    expect(read.space).toBe("srgb");
    expect(read.stops.length).toBeGreaterThan(8);
    // Mixed plainly, the steps give what OKLCH gives.
    for (let at = 3; at < 100; at += 7) {
      const [fine, steps] = [rgb(colorAt(blueToYellow, at)), rgb(colorAt(read, at))];
      expect(apart(fine, steps)).toBeLessThan(8);
    }
    // Two shades of grey need none, and a hard edge stays hard.
    const greys = gradient([
      ["#222", 0],
      ["#222", 50],
      ["oklch(1 0 0)", 50],
      ["white", 100],
    ]);
    expect(formatGradient(greys, { fallback: true })).toBe(
      "linear-gradient(90deg, #222222 0%, #222222 50%, #ffffff 50%, #ffffff 100%)",
    );
  });
});

describe("colorAt", () => {
  it("mixes in the gradient's space", () => {
    const stops: [string, number][] = [
      ["#ff0000", 0],
      ["#0000ff", 100],
    ];
    expect(rgb(colorAt(gradient(stops, { space: "srgb" }), 50))).toEqual([128, 0, 128, 1]);
    // From red to blue by way of magenta, not through green. The magenta is brighter than hex can say,
    // so the text says all of it.
    expect(colorAt(gradient(stops), 50)).toMatch(/^oklch\(0\.54\d* 0\.28\d* 326\.\d+\)$/);
  });

  it("doesn't darken on the way to transparent, and gives a grey no hue of its own", () => {
    const fade = gradient([
      ["#ff0000", 0],
      ["transparent", 100],
    ]);
    expect(rgb(colorAt(fade, 50))).toEqual([255, 0, 0, 0.5]);
    expect(rgb(colorAt({ ...fade, space: "srgb" }, 50))).toEqual([255, 0, 0, 0.5]);
    const toWhite = gradient([
      ["#0000ff", 0],
      ["white", 100],
    ]);
    const { h } = convertColor(parseColor(colorAt(toWhite, 50)) as never, "oklch");
    expect(Math.abs(h - 264)).toBeLessThan(6);
  });

  it("gives the later colour at a hard edge, and the ends beyond the ends", () => {
    const flag = gradient([
      ["red", 10],
      ["red", 50],
      ["blue", 50],
      ["blue", 90],
    ]);
    expect(colorAt(flag, 50)).toBe("blue");
    expect(rgb(colorAt(flag, 49.99))).toEqual([255, 0, 0, 1]);
    expect(colorAt(flag, 0)).toBe("red");
    expect(colorAt(flag, 100)).toBe("blue");
    expect(colorAt(gradient([]), 50)).toBe("transparent");
  });

  it("adds a stop that changes nothing", () => {
    // The colour at 30 is one that a usual screen doesn't have.
    const before = gradient([
      ["#7c3aed", 0],
      ["#22d3ee", 100],
    ]);
    const after = {
      ...before,
      stops: [...before.stops, { id: "new", color: colorAt(before, 30), at: 30 }],
    };
    for (const at of [10, 29, 31, 60, 90]) {
      const [a, b] = [rgb(colorAt(before, at)), rgb(colorAt(after, at))];
      expect(apart(a, b)).toBeLessThan(3);
    }
  });

  it("leaves the mixing to the page where only the page knows the colour", () => {
    const brand = gradient([
      ["var(--primary)", 0],
      ["white", 50],
    ]);
    expect(colorAt(brand, 10)).toBe("color-mix(in oklch, var(--primary), white 20%)");
  });
});
