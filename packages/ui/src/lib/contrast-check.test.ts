import { describe, expect, it } from "vitest";
import { defaultTheme } from "../../test/themes.js";
import { checkPair, checkTheme } from "./contrast-check.js";
import { themePairs } from "./token-source.js";

describe("checkPair", () => {
  // The first column by WCAG's formula, the second from the examples of the published APCA package.
  it.each([
    ["#000", "#fff", 21, 106.04],
    ["#fff", "#000", 21, -107.88],
    ["#888", "#fff", 3.54, 63.06],
    ["#fff", "#888", 3.54, -68.54],
    ["#000", "#aaa", 9.04, 58.15],
    ["#aaa", "#000", 9.04, -56.24],
    ["#123", "#def", 13.65, 91.67],
    ["#def", "#123", 13.65, -93.07],
    ["#fff", "#fff", 1, 0],
  ])("measures %s on %s", (text, surface, ratio, lc) => {
    const result = checkPair(text, surface);
    expect(result.ratio).toBeCloseTo(ratio, 1);
    expect(result.lc).toBeCloseTo(lc, 1);
  });

  it("says what the ratio is enough for, and asks less of an edge", () => {
    expect(checkPair("#000", "#fff")).toMatchObject({ level: "AAA", passes: true, reads: true });
    expect(checkPair("#767676", "#fff")).toMatchObject({ level: "AA", passes: true });
    expect(checkPair("#888", "#fff")).toMatchObject({ level: "AA large", passes: false });
    expect(checkPair("#888", "#fff", "large").passes).toBe(true);
    expect(checkPair("#888", "#fff", "edge").passes).toBe(true);
    expect(checkPair("#aaa", "#fff", "edge")).toMatchObject({ level: "fail", passes: false });
  });

  it("finds dim text on black, which the ratio lets through", () => {
    expect(checkPair("#777", "#000")).toMatchObject({ passes: true, reads: false });
  });

  it("measures a see-through colour as it is seen", () => {
    expect(checkPair("rgb(255 255 255 / 50%)", "#0000ff")).toEqual(
      checkPair("rgb(127.5 127.5 255)", "#0000ff"),
    );
    expect(checkPair("#000", "rgb(0 0 0 / 50%)").ratio).toBeCloseTo(
      checkPair("#000", "#808080").ratio,
      1,
    );
  });

  it("fails what is no colour", () => {
    expect(checkPair("var(--primary)", "#fff")).toEqual({
      ratio: 1,
      level: "fail",
      lc: 0,
      reads: false,
      passes: false,
    });
  });
});

describe("checkTheme", () => {
  it("finds nothing wrong with the default theme, whose dim text in the dark only reads less well", () => {
    for (const mode of ["light", "dark"] as const) {
      const results = checkTheme(defaultTheme, mode);
      expect(results).toHaveLength(themePairs.length);
      expect(results.filter(({ passes }) => !passes)).toEqual([]);
    }
    const dim = checkTheme(defaultTheme, "dark").find(
      ({ text, surface }) => text === "--muted-foreground" && surface === "--background",
    );
    expect(dim).toMatchObject({ level: "AAA", passes: true, reads: false });
  });

  it("puts the worst pair of a broken theme first", () => {
    const light = { ...defaultTheme.light, foreground: "#ddd", input: "#aaa", card: "#fff" };
    const results = checkTheme({ light, dark: {} }, "light");
    expect(results[0]).toMatchObject({ text: "--foreground", use: "text", passes: false });
    const passes = results.map((result) => result.passes);
    expect(passes.lastIndexOf(false)).toBeLessThan(passes.indexOf(true));
    expect(results.filter((result) => !result.passes).map(({ text }) => text)).toContain("--input");
  });

  it("takes names with their dashes too, and leaves out what the theme doesn't state", () => {
    const light = { "--background": "#fff", "--foreground": "#000" };
    expect(checkTheme({ light, dark: {} }, "light")).toEqual([
      expect.objectContaining({ text: "--foreground", surface: "--background", level: "AAA" }),
    ]);
    const dark = { "--background": "#000", "--foreground": "#fff" };
    expect(checkTheme({ light, dark }, "dark")[0]?.lc).toBeLessThan(0);
  });
});
