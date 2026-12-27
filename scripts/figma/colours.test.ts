import { describe, expect, it } from "vitest";
import { rgbaOf, sameColour, shadowsOf } from "./colours.ts";
import { listed } from "./lengths.ts";

describe("colours", () => {
  it("are red, green, blue and opacity from 0 to 1, whatever way a browser writes them", () => {
    expect(rgbaOf("rgb(255 0 0 / 0.5)")).toEqual([1, 0, 0, 0.5]);
    expect(rgbaOf("oklch(1 0 0)")).toEqual([1, 1, 1, 1]);
    expect(rgbaOf("color(srgb 0 0.5 1)")).toEqual([0, 0.5, 1, 1]);
    expect(rgbaOf("rgba(0, 0, 0, 0)")).toEqual([0, 0, 0, 0]);
  });
  it("outside of what a plain screen shows are cut off", () => {
    for (const part of rgbaOf("oklch(0.7 0.4 150)")) expect(part >= 0 && part <= 1).toBe(true);
  });
  it("are alike when nobody can see the difference, or when neither can be seen", () => {
    expect(sameColour([0.5, 0.5, 0.5, 1], [0.503, 0.5, 0.5, 1])).toBe(true);
    expect(sameColour([0.5, 0.5, 0.5, 1], [0.55, 0.5, 0.5, 1])).toBe(false);
    expect(sameColour([1, 0, 0, 0], [0, 1, 0, 0])).toBe(true);
  });
});

describe("a list in a style", () => {
  it("is split at its own commas and not at those in brackets", () => {
    expect(listed("rgb(1, 2, 3) 0px, linear-gradient(red, blue)")).toEqual([
      ...["rgb(1, 2, 3) 0px", "linear-gradient(red, blue)"],
    ]);
  });
});

describe("shadows", () => {
  it("have a place, a blur, a spread and a colour", () => {
    expect(
      shadowsOf("rgba(0, 0, 0, 0.1) 0px 1px 2px -1px, oklch(0.5 0.2 20) 0px 0px 0px 3px inset"),
    ).toEqual([
      { inner: false, x: 0, y: 1, blur: 2, spread: -1, colour: "rgba(0, 0, 0, 0.1)" },
      { inner: true, x: 0, y: 0, blur: 0, spread: 3, colour: "oklch(0.5 0.2 20)" },
    ]);
    expect(shadowsOf("none")).toEqual([]);
  });
});
