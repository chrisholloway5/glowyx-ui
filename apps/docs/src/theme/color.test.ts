import { converter, formatHex, parse, wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import {
  contrast,
  exactOklch,
  fitToSrgb,
  hexToOklch,
  hexToRgb,
  oklchCss,
  oklchToRgb,
  readOklch,
  rgbToHex,
} from "./color.ts";

const hexes = Array.from({ length: 4096 }, (_, i) => {
  const [r, g, b] = [i >> 8, (i >> 4) & 15, i & 15].map((digit) => digit.toString(16).repeat(2));
  return `#${r}${g}${b}`;
});
const oklch = converter("oklch");
const toRgb = converter("rgb");

describe("the theme maker's colour arithmetic", () => {
  it("reads OKLCH as culori does", () => {
    for (const hex of hexes) {
      const [l, c, h] = hexToOklch(hex);
      const theirs = oklch(hex);
      expect(l, hex).toBeCloseTo(theirs?.l ?? 0, 4);
      expect(c, hex).toBeCloseTo(theirs?.c ?? 0, 4);
      if (c > 0.001)
        expect(Math.cos(((h - (theirs?.h ?? 0)) * Math.PI) / 180), hex).toBeCloseTo(1, 5);
    }
  });

  it("writes every colour so that it reads back as the same hex", () => {
    for (const hex of hexes) {
      const [l, c, h] = exactOklch(hex);
      expect(rgbToHex(oklchToRgb([l, c, h]))).toBe(hex);
      expect(formatHex(parse(`oklch(${l} ${c} ${h})`))).toBe(hex);
    }
    expect(exactOklch("#2351de")).toEqual([0.5, 0.22, 265]);
  });

  it("fits a colour into sRGB by its chroma alone", () => {
    for (let l = 0.02; l < 1; l += 0.07) {
      for (let h = 0; h < 360; h += 7) {
        const [lightness, c, hue] = fitToSrgb([l, 0.4, h]);
        expect(lightness).toBeCloseTo(l, 3);
        const { r, g, b } = toRgb({ mode: "oklch", l: lightness, c, h: hue });
        // Within half a step of the 256 a screen has.
        for (const channel of [r, g, b]) expect(Math.abs(channel - 0.5)).toBeLessThan(0.502);
      }
    }
  });

  it("reads the colours that our files write, and nothing else", () => {
    expect(readOklch("oklch(0.5 0.22 265)")).toEqual([0.5, 0.22, 265]);
    expect(readOklch(" oklch(50% 25% -95deg) ")).toEqual([0.5, 0.1, 265]);
    expect(readOklch(oklchCss([1, 0, 0]))).toEqual([1, 0, 0]);
    for (const text of ["oklch(0 0 0 / 0.6)", "#2351de", "var(--primary)", "1rem", "", undefined])
      expect(readOklch(text), text).toBeUndefined();
  });

  it("measures contrast as culori does", () => {
    for (let i = 0; i < hexes.length; i += 7) {
      const [a, b] = [hexes[i] as string, hexes[(i * 31 + 5) % hexes.length] as string];
      expect(contrast(hexToRgb(a), hexToRgb(b))).toBeCloseTo(wcagContrast(a, b), 2);
    }
  });
});
