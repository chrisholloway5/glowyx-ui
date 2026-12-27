import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Color, converter, differenceEuclidean, formatHex, parse } from "culori";
import { describe, expect, it } from "vitest";
import { quickest } from "../../test/quickest.js";
import { defaultTheme, ownThemes } from "../../test/themes.js";
import { checkTheme } from "./contrast-check.js";
import { deriveTheme, type ThemeSeed, type ThemeValues } from "./theme-derive.js";

const modes = ["light", "dark"] as const;
const hexOf = (value: string | undefined) => formatHex(parse(value ?? "") as Color);
const toOklch = converter("oklch");
const apart = differenceEuclidean("oklab");
const distance = (a = "", b = "") => apart(parse(a) as Color, parse(b) as Color);
const lightness = (value: string | undefined) => Number(/\((-?[\d.]+) /.exec(value ?? "")?.[1]);
const formatOklch = (hex: string) => `(${toOklch(hex)?.l} ${toOklch(hex)?.c} `;
const chroma = (value: string | undefined) => Number(/ ([\d.]+) /.exec(value ?? "")?.[1]);
const hue = (value: string | undefined) => Number(/ ([\d.]+)\)$/.exec(value ?? "")?.[1]);

/** The pairs that fail in either mode, in words. */
const failed = (theme: ThemeValues) =>
  modes.flatMap((mode) =>
    checkTheme(theme, mode)
      .filter(({ passes }) => !passes)
      .map(({ text, surface, ratio }) => `${mode}: ${text} on ${surface}, ${ratio.toFixed(2)}`),
  );

/** Seeded, so that a failure can be repeated. */
function draws(seed: number) {
  let at = seed;
  const next = () => {
    at = (at * 48_271) % 2_147_483_647;
    return at / 2_147_483_647;
  };
  return {
    next,
    hex: () =>
      `#${Math.floor(next() * 0x1000000)
        .toString(16)
        .padStart(6, "0")}`,
  };
}

describe("deriveTheme", () => {
  it("knows the colours of the default theme as its stylesheet has them", () => {
    const source = readFileSync(join(import.meta.dirname, "theme-derive.ts"), "utf8");
    const rows = source.matchAll(/^ {2}"?([\w-]+)"?: \["([\d. ]+)", "([\d. ]+)"\],$/gm);
    const plain = (value = "") => /^oklch\(([\d.]+ [\d.]+ [\d.]+)\)$/.exec(value)?.[1];
    const wanted = Object.keys(defaultTheme.light).flatMap((name) => {
      const colors = modes.map((mode) => plain(defaultTheme[mode][name]));
      // Whether white or black stands on a chart's colour is worked out.
      return colors[0] && !/-on-\d+$/.test(name) ? [[name, ...colors]] : [];
    });
    expect(wanted.length).toBeGreaterThan(50);
    expect(Array.from(rows, ([, ...row]) => row)).toEqual(expect.arrayContaining(wanted));

    const made = deriveTheme({ primary: "#2351de" });
    expect(made.light).toMatchObject({
      overlay: defaultTheme.light.overlay,
      "popup-shadow": defaultTheme.light["popup-shadow"],
      radius: defaultTheme.light.radius,
    });
    expect(made.dark).toMatchObject({
      overlay: defaultTheme.dark.overlay,
      "popup-shadow": defaultTheme.dark["popup-shadow"],
    });
  });

  it("gives the default theme back for its own colour", () => {
    const made = deriveTheme({ primary: "#2351de" });
    for (const mode of modes)
      for (const [name, value] of Object.entries(made[mode])) {
        if (!value.startsWith("oklch(")) continue;
        // A few of its colours lie outside sRGB. What a screen makes of them is this close.
        const away = distance(hexOf(value), hexOf(defaultTheme[mode][name]));
        expect(away, `${mode} ${name}`).toBeLessThan(0.02);
      }
    expect(made.moved).toEqual({ light: {}, dark: { primary: expect.any(Number) } });
  });

  it("passes every check in both modes, whatever is asked for", () => {
    const { next, hex } = draws(20_261_226);
    const maybe = <Value>(value: () => Value) => (next() < 0.5 ? value() : undefined);
    const grey: string[] = [];
    for (let round = 0; round < 250; round++) {
      const seed: ThemeSeed = {
        primary: hex(),
        background: maybe(hex),
        accent: maybe(hex),
        warmth: maybe(() => next() * 4),
      };
      const theme = deriveTheme(seed);
      expect(failed(theme), JSON.stringify(seed)).toEqual([]);
      if (chroma(formatOklch(seed.primary)) > 0.08)
        for (const mode of modes)
          if (chroma(theme[mode]["glow-1"]) < 0.04) grey.push(JSON.stringify(seed));
      // A search without an end would come out at black or at white.
      const [day, night] = modes.map((mode) => lightness(theme[mode].primary)) as [number, number];
      const own = lightness(formatOklch(seed.primary));
      expect(day, JSON.stringify(seed)).toBeGreaterThan(Math.min(own - 0.001, 0.25));
      expect(night, JSON.stringify(seed)).toBeLessThan(Math.max(own + 0.001, 0.94));
    }
    // A colour's glow is a colour.
    expect(grey).toEqual([]);
  }, 60_000);

  it("keeps the brand where its words can be read, and says how far it moved where they can't", () => {
    const violet = deriveTheme({ primary: "#6d28d9" });
    expect(hexOf(violet.light.primary)).toBe("#6d28d9");
    expect(violet.moved.light).toEqual({});
    const lemon = deriveTheme({ primary: "#e6ff00" });
    expect(hexOf(lemon.dark.primary)).toBe("#e6ff00");
    expect(lemon.moved.dark).toEqual({});
    expect(lemon.moved.light.primary).toBeGreaterThan(0.3);
  });

  it("gives the same theme for the same seed, however the colour is written", () => {
    const made = deriveTheme({ primary: "#2255dd", accent: "#ff7700", warmth: 2 });
    expect(deriveTheme({ primary: "#2255dd", accent: "#ff7700", warmth: 2 })).toEqual(made);
    expect(deriveTheme({ primary: " 25D ", accent: "#F70", warmth: 2 })).toEqual(made);
    const same = deriveTheme({ primary: "oklch(50% 0.22 265deg)" });
    expect(same).toEqual(deriveTheme({ primary: "OKLCH(.5 .22 -95)" }));
    expect(hexOf(same.light.primary)).toBe("#2351de");
  });

  it("gives greys without a trace of hue for a grey", () => {
    const { light, dark } = deriveTheme({ primary: "#777777" });
    for (const values of [light, dark])
      for (const [name, value] of Object.entries(values)) {
        if (!value.startsWith("oklch(") || /^(?:chart|destructive|success|warning|info)/.test(name))
          continue;
        expect(chroma(value), `${name}: ${value}`).toBe(0);
      }
  });

  it("keeps the page's colour in the mode that it belongs to, and gives the other its hue", () => {
    const paper = deriveTheme({ primary: "#2351de", background: "#f6efe0" });
    expect(hexOf(paper.light.background)).toBe("#f6efe0");
    expect(paper.moved.light.background).toBeUndefined();
    expect(paper.moved.dark.background).toBeUndefined();
    for (const { background, muted, border } of [paper.light, paper.dark])
      for (const value of [background, muted, border]) {
        expect(chroma(value)).toBeGreaterThan(0);
        expect(Math.abs(hue(value) - 86)).toBeLessThan(5);
      }
    const night = deriveTheme({ primary: "#2351de", background: "#000" });
    expect(hexOf(night.dark.background)).toBe("#000000");
    expect(hexOf(night.light.background)).toBe(hexOf("oklch(0.99 0 0)"));
  });

  it("moves a page that is neither light nor dark, and says so", () => {
    const { light, dark, moved } = deriveTheme({ primary: "#2351de", background: "#b8a88a" });
    expect(light.background).toMatch(/^oklch\(0\.9 /);
    expect(moved.light.background).toBeGreaterThan(0.1);
    expect(moved.dark.background).toBeUndefined();
    expect(dark.background).toMatch(/^oklch\(0\.15 /);
  });

  it("uses the second colour for a glow, and a tint of it for accent", () => {
    const { light, dark, moved } = deriveTheme({ primary: "#2351de", accent: "#d97706" });
    for (const values of [light, dark]) {
      expect(Math.abs(hue(values.accent) - 58)).toBeLessThan(4);
      expect(Math.abs(hue(values["accent-foreground"]) - 58)).toBeLessThan(4);
      expect(distance(values["glow-2"], "#d97706")).toBeLessThan(0.15);
    }
    for (const mode of modes) {
      const isKept = hexOf((mode === "light" ? light : dark)["glow-2"]) === "#d97706";
      expect(moved[mode].accent === undefined).toBe(isKept);
    }
  });

  it("takes on more colour or none at all", () => {
    const at = (warmth: number) => chroma(deriveTheme({ primary: "#2351de", warmth }).light.border);
    expect(at(0)).toBe(0);
    expect(at(1)).toBe(0.008);
    expect(at(3)).toBe(0.024);
    // Past its ends it stays at them.
    expect([at(-1), at(99), at(Number.NaN)]).toEqual([0, 0.032, 0]);
  });

  it("sets the corner, unless that is no length", () => {
    const corner = (radius?: number) => deriveTheme({ primary: "#2351de", radius }).light.radius;
    expect([corner(0), corner(0.25), corner()]).toEqual(["0rem", "0.25rem", "1rem"]);
    expect([corner(-1), corner(Number.NaN), corner(Number.POSITIVE_INFINITY)]).toEqual(
      Array.from({ length: 3 }, () => "1rem"),
    );
  });

  describe("from another theme", () => {
    const paper = deriveTheme({ primary: "#be185d", background: "#f6efe0", radius: 0.25 });
    const night = { light: { ...paper.dark, radius: "0" }, dark: paper.dark };
    /** Small print that only just reads, as somebody might draw it. */
    const narrow = {
      light: { ...paper.light, muted: "oklch(0.88 0.01 4)" },
      dark: { ...paper.dark, popover: "oklch(0.3 0.012 4)", muted: "oklch(0.36 0.01 4)" },
    };
    const starts: [string, ThemeValues][] = [
      ["one on paper", paper],
      ["one that is dark in both modes", night],
      ["a narrow one", narrow],
      ...ownThemes.map(({ name, light, dark }): [string, ThemeValues] => [name, { light, dark }]),
    ];

    it.each(starts)(
      "leaves the surfaces of %s alone, and passes what that one passes",
      (_, from) => {
        const before = new Set(failed(from).map((line) => line.split(",")[0]));
        for (const primary of ["#2351de", "#e6ff00", "#111111"]) {
          const made = deriveTheme({ primary, from });
          for (const mode of modes)
            for (const name of ["background", "card", "muted", "foreground", "accent", "border"])
              expect(made[mode][name], name).toBe(from[mode][name]);
          const now = failed(made).filter((line) => !before.has(line.split(",")[0] ?? ""));
          expect(now, primary).toEqual([]);
        }
      },
    );

    it("changes nothing in the theme it is given, and keeps what is no colour", () => {
      const from = {
        light: { background: "oklch(1 0 0)", radius: "3px", "my-size": "url(x)", primary: "red" },
        dark: { background: "oklch(0.1 0 0)" },
      };
      const before = structuredClone(from);
      const made = deriveTheme({ primary: "#2351de", from });
      expect(from).toEqual(before);
      expect(made.light).toMatchObject({ radius: "3px", "my-size": "url(x)" });
      expect(hexOf(made.light.primary)).toBe("#2351de");
      expect(made.dark.primary).toMatch(/^oklch/);
      expect(failed(deriveTheme({ primary: "#e6ff00", from: { light: {}, dark: {} } }))).toEqual(
        [],
      );
    });
  });

  it("says which colour it can't read, and is quick about it", () => {
    for (const text of ["", "blue-ish", "#12", "#12345g", "oklch(2 0 0)", "var(--primary)"]) {
      expect(() => deriveTheme({ primary: text }), text).toThrow(/primary colour/);
      expect(() => deriveTheme({ primary: "#000", background: text }), text).toThrow(/background/);
    }
    for (const piece of [" ", "1", ".", "#", "oklch(", "0 ", "1.1"]) {
      const text = `oklch(${piece.repeat(20_000)}`;
      const time = quickest(500, () => {
        expect(() => deriveTheme({ primary: text })).toThrow();
        deriveTheme({ primary: "#2351de", from: { light: { primary: text }, dark: {} } });
      });
      expect(time, piece).toBeLessThan(500);
    }
  });
});
