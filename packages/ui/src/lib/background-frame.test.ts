import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  type BackgroundQuiet,
  backgroundClasses,
  quietAttribute,
  quietCss,
  toneColors,
} from "./background-frame.js";
import { cobalt, coral, sun } from "./glow.js";

const tokens = readFileSync(join(import.meta.dirname, "../styles/tokens.css"), "utf8");

describe("backgroundClasses", () => {
  it("mark it as ours, keep it out of the way and out of forced colours and print", () => {
    expect(backgroundClasses.split(" ")).toEqual(
      expect.arrayContaining([
        "glowyx",
        "pointer-events-none",
        "-z-10",
        "forced-colors:hidden",
        "print:hidden",
      ]),
    );
  });
});

describe("quietAttribute", () => {
  it.each<[BackgroundQuiet | undefined, string | undefined]>([
    [true, "center"],
    [false, undefined],
    [undefined, undefined],
    ["center", "center"],
    ["start", "start"],
    ["bottom", "bottom"],
  ])("says %j as %j", (quiet, expected) => {
    expect(quietAttribute(quiet)).toBe(expected);
  });
});

// Where each zone lies is in e2e/items/background-frame.spec.ts: jsdom draws no mask.
describe("quietCss", () => {
  it("has a rule for each zone, in both spellings of mask-image", () => {
    const css = quietCss("[data-glowyx-test]");
    for (const zone of ["center", "start", "end", "top", "bottom"]) {
      expect(css).toContain(`[data-glowyx-test][data-quiet=${zone}]{-webkit-mask-image:`);
    }
    expect(css.match(/;mask-image:/g)).toHaveLength(7);
  });

  it("can fade a layer inside alone", () => {
    const css = quietCss("[data-glowyx-test]", "[data-test-marks]");
    expect(css).toContain("[data-glowyx-test][data-quiet=top] [data-test-marks]{");
    expect(css).not.toContain("[data-quiet=top]{");
  });

  it("holds nothing that React 18 escapes in a style element", () => {
    expect(quietCss("[data-glowyx-test]", "[data-test-marks]")).not.toMatch(/[&<>"']/);
  });
});

describe("toneColors", () => {
  it("gives the three lights in their order, and begins again after them", () => {
    expect(toneColors("glow", undefined, 3)).toEqual([cobalt, coral, sun]);
    expect(toneColors(undefined, undefined, 2)).toEqual([cobalt, coral]);
    expect(toneColors("glow", [], 5)).toEqual([cobalt, coral, sun, cobalt, coral]);
  });

  it.each([
    ["primary", "primary"],
    ["neutral", "foreground"],
  ] as const)("gives %s as --%s for each, with light mode's value", (tone, token) => {
    const value = new RegExp(`--${token}:\\s*(oklch[^;]+);`).exec(tokens)?.[1];
    expect(toneColors(tone, undefined, 2)).toEqual(Array(2).fill(`var(--${token}, ${value})`));
  });

  it("prefers the caller's colours, and repeats the last one", () => {
    expect(toneColors("primary", ["gold", "teal"], 3)).toEqual(["gold", "teal", "teal"]);
  });
});
