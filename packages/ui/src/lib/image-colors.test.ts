import { describe, expect, it } from "vitest";
import { contrastRatio, convertColor, type OklchColor } from "./color-math.js";
import { imageColors, noImageColors } from "./image-colors.js";

type Rgba = readonly [number, number, number, number?];

/** A picture of 48 by 48, each pixel as `at` says. */
function draw(at: (x: number, y: number) => Rgba, width = 48, height = 48): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, alpha = 255] = at(x, y);
      pixels.set([r, g, b, alpha], (y * width + x) * 4);
    }
  }
  return pixels;
}
const colorsOf = (at: (x: number, y: number) => Rgba, count?: number) =>
  imageColors(draw(at), 48, 48, count);

const blue: Rgba = [30, 70, 200];
const orange: Rgba = [240, 130, 30];
const white: Rgba = [255, 255, 255];
const black: Rgba = [0, 0, 0];

const read = (css: string): OklchColor => {
  const [, l, c, h] = /^oklch\((\S+) (\S+) (\S+)\)$/.exec(css) ?? [];
  if (h === undefined) throw new Error(`no colour: ${css}`);
  return { space: "oklch", l: Number(l), c: Number(c), h: Number(h), alpha: 1 };
};
/** The two colours of a variable: by day and in the dark. */
const modes = (style: object, name: string) =>
  [...String((style as Record<string, string>)[name]).matchAll(/oklch\([^)]*\)/g)].map(([css]) =>
    read(css),
  ) as [OklchColor, OklchColor];

describe("imageColors", () => {
  it("finds both colours of a picture of two, with their shares", () => {
    const { colors, main } = colorsOf((x) => (x < 36 ? blue : orange));
    expect(colors.map(({ share }) => share)).toEqual([0.75, 0.25]);
    const [first, second] = colors.map(({ color }) => convertColor(read(color), "rgb"));
    for (const [found, meant] of [
      [first, blue],
      [second, orange],
    ] as const) {
      expect(Math.abs((found?.r ?? 0) - meant[0])).toBeLessThan(3);
      expect(Math.abs((found?.g ?? 0) - meant[1])).toBeLessThan(3);
      expect(Math.abs((found?.b ?? 0) - meant[2])).toBeLessThan(3);
    }
    expect([colors[0]?.color, colors[1]?.color]).toContain(main);
  });

  it("takes light and shade on one thing for one colour", () => {
    const { colors } = colorsOf((x) => [30 + x / 2, 70 + x / 2, 200 + x / 2]);
    expect(colors).toHaveLength(1);
  });

  it("gives at most as many as it is asked for, and the largest", () => {
    const stripes: Rgba[] = [blue, orange, [30, 160, 60], [200, 30, 60]];
    const at = (x: number) => stripes[x < 24 ? 0 : x < 36 ? 1 : x < 43 ? 2 : 3] as Rgba;
    expect(colorsOf(at).colors).toHaveLength(4);
    const two = colorsOf(at, 2);
    expect(two.colors.map(({ share }) => share)).toEqual([0.5, 0.25]);
    expect(colorsOf(at, 0).colors).toHaveLength(1);
  });

  it("doesn't take a speck for the main colour, however bright it is", () => {
    const { main } = colorsOf((x, y) => (x < 4 && y < 20 ? [255, 0, 0] : [70, 100, 130]));
    expect(read(main as string).h).toBeGreaterThan(200);
  });

  it("leaves out a plain border and clear pixels, and keeps white inside", () => {
    const inside = (x: number, y: number) => x >= 12 && x < 36 && y >= 12 && y < 36;
    const product = colorsOf((x, y) => (inside(x, y) ? orange : white));
    expect(product.colors.map(({ share }) => share)).toEqual([1]);
    const cut = colorsOf((x, y) => (inside(x, y) ? orange : [0, 0, 0, 0]));
    expect(cut.colors).toEqual(product.colors);
    // The bars of a film are above and below only.
    const film = colorsOf((x, y) => (y < 8 || y >= 40 ? black : x < 24 ? blue : orange));
    expect(film.colors.map(({ share }) => share)).toEqual([0.5, 0.5]);
    const flag = colorsOf((x) => (x < 16 ? blue : x < 32 ? white : orange));
    expect(flag.colors).toHaveLength(3);
  });

  it("finds a white picture white, and nothing in a clear one", () => {
    expect(colorsOf(() => white).colors).toEqual([{ color: "oklch(1 0 0)", share: 1 }]);
    expect(colorsOf(() => [9, 9, 9, 0])).toEqual(noImageColors);
    expect(imageColors([], 0, 0)).toEqual(noImageColors);
  });

  it("has no main colour for a grey photo, and then the theme's own surface and text", () => {
    // The noise of a camera.
    const grey = colorsOf((x, y) => {
      const light = 60 + 3 * x;
      return [light + ((x * 7 + y * 3) % 9), light, light + ((x * 5 + y * 11) % 9)];
    });
    expect(grey.main).toBeUndefined();
    expect(grey.colors.length).toBeGreaterThan(0);
    expect(grey.style).toEqual({
      "--glowyx-image-color": "var(--primary)",
      "--glowyx-image-surface": "var(--muted)",
      "--glowyx-image-ink": "var(--foreground)",
    });
  });

  it("gives an ink with 4.5:1 and a colour with 3:1 on the surface, for every hue in both modes", () => {
    for (let hue = 0; hue < 360; hue += 3.6) {
      for (const [l, c] of [
        [0.85, 0.12],
        [0.6, 0.25],
        [0.3, 0.1],
      ] as const) {
        const { r, g, b } = convertColor({ space: "oklch", l, c, h: hue, alpha: 1 }, "rgb");
        const { style } = imageColors(
          draw(() => [r, g, b], 4, 4),
          4,
          4,
        );
        const surface = modes(style, "--glowyx-image-surface");
        const ink = modes(style, "--glowyx-image-ink");
        const color = modes(style, "--glowyx-image-color");
        for (const mode of [0, 1] as const) {
          expect(contrastRatio(ink[mode], surface[mode]), `${hue}`).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(color[mode], surface[mode]), `${hue}`).toBeGreaterThanOrEqual(3);
        }
        expect(surface[0].l).toBeGreaterThan(0.9);
        expect(surface[1].l).toBeLessThan(0.3);
      }
    }
  });

  it("gives the same for the same picture, and for one that is turned", () => {
    const at = (x: number, y: number): Rgba => [(x * 5) % 256, (y * 5) % 256, (x * y) % 256];
    expect(colorsOf(at)).toEqual(colorsOf(at));
    expect(colorsOf((x, y) => at(y, x))).toEqual(colorsOf(at));
  });

  it("can be stored", () => {
    const found = colorsOf((x) => (x < 30 ? blue : orange));
    expect(JSON.parse(JSON.stringify(found))).toEqual(found);
  });
});
