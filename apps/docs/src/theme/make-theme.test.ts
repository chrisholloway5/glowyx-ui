import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  type Color,
  clampRgb,
  converter,
  differenceEuclidean,
  formatHex,
  parse,
  wcagContrast,
} from "culori";
import { describe, expect, it } from "vitest";
import { looksOf } from "../../../../scripts/theme/resolve.ts";
import { loadGroups } from "../../../../scripts/theme/tokens.ts";
import { weakPairs } from "../../../../scripts/theme/weak-pairs.ts";
import { readThemeCss, type ThemeValues } from "../content/theme-css.ts";
import { ownTheme } from "../generated/theme-starts";
import { oklchCss, readOklch } from "./color.ts";
import { explain } from "./explain.ts";
import {
  GLOW_ON_CARD,
  glowInText,
  glowUnderText,
  type Mode,
  makeTheme,
  type Palette,
  paletteOf,
  type Theme,
  themeOf,
  valuesOf,
} from "./make-theme.ts";
import { chartTextPairs, edgePairs, linkPairs, shares, textPairs } from "./pairs.ts";
import { defaultSettings } from "./settings.ts";
import { starters } from "./starters.ts";

const ui = join(import.meta.dirname, "../../../../packages/ui/src");
const toRgb = converter("rgb");
const toOklab = converter("oklab");
const toOklch = converter("oklch");
const distance = differenceEuclidean("oklab");
const modes = ["light", "dark"] as const satisfies Mode[];

const digits = (value: number) => value.toString(16).padStart(2, "0");
/** Every sixth of each channel, every grey, and the colours most likely to break something. */
const inputs = [
  ...Array.from({ length: 343 }, (_, i) => {
    const at = (n: number) => digits(Math.round((n * 255) / 6));
    return `#${at(Math.floor(i / 49))}${at(Math.floor(i / 7) % 7)}${at(i % 7)}`;
  }),
  ...Array.from({ length: 256 }, (_, i) => `#${digits(i).repeat(3)}`),
  ...["#2351de", "#e6ff00", "#ffd600", "#f97316", "#8b5cf6", "#00ddbb", "#00ee99", "#010101"],
  ...["#fefefe", "#0000ff", "#ffff00", "#ff00ff", "#00ffff", "#992266", "#c8b6a6", "#1e3a8a"],
];

const parsed = (css: string) => parse(css) as Color;
/** What a screen shows of it, in 256 steps. */
const rgb = (color: Color) => parsed(formatHex(clampRgb(toRgb(color)) as Color) as string);

/** As a browser lays one colour over another. */
function over(top: Color, alpha: number, under: Color): Color {
  const [a, b] = [toRgb(top), toRgb(under)];
  const at = (key: "r" | "g" | "b") => a[key] * alpha + b[key] * (1 - alpha);
  return { mode: "rgb", r: at("r"), g: at("g"), b: at("b") };
}

/** color-mix(in oklab, a share, b) */
function mix(a: Color, share: number, b: Color): Color {
  const [x, y] = [toOklab(a), toOklab(b)];
  const at = (key: "l" | "a" | "b") => x[key] * share + y[key] * (1 - share);
  return rgb({ mode: "oklab", l: at("l"), a: at("a"), b: at("b") });
}

interface Measured {
  what: string;
  ratio: number;
  least: number;
}

/** Every meeting of two colours that the library or this site draws. */
function measure(palette: Palette, mode: Mode): Measured[] {
  // Measured on the text that people copy, or a fault in color.ts would excuse itself.
  const exact = (name: string) => parsed(oklchCss(palette[name] ?? [0, 0, 0]));
  const all: Measured[] = [];
  const ask = (what: string, a: Color | undefined, b: Color | undefined, least: number) =>
    all.push({ what, ratio: wcagContrast(a as Color, b as Color), least });
  const at = (name: string) => rgb(exact(name));
  /** A browser mixes the colours as they are written, and rounds after that. */
  const inked = (name: string, share: number) => mix(exact(name), share, exact("foreground"));

  for (const [a, b] of [...textPairs, ...linkPairs, ...chartTextPairs])
    ask(`${a} on ${b}`, at(a), at(b), 4.5);
  for (const [a, b] of edgePairs) ask(`${a} on ${b}`, at(a), at(b), 3);
  const [ink, muted, primary] = [at("foreground"), at("muted"), at("primary")];
  for (const name of ["background", "card", "popover"]) {
    const surface = at(name);
    const hovered = over(primary, shares.hovered, surface);
    const words = at("primary-foreground");
    ask(`a hovered button's words on ${name}`, words, hovered, 4.5);
    ask(`a pressed button's words on ${name}`, words, over(ink, shares.pressed, hovered), 4.5);
    ask(`a pressed link on ${name}`, primary, over(ink, shares.pressedLink, surface), 4.5);
    const icon = over(ink, shares.pressedIconLink, over(muted, shares.hoveredIconLink, surface));
    ask(`a pressed icon link on ${name}`, primary, icon, 4.5);
    for (const share of shares.pressedToggle) {
      const fill = over(primary, share, surface);
      ask(`a toggle's words at ${share} on ${name}`, ink, fill, 4.5);
      ask(`a toggle's edge at ${share} on ${name}`, primary, fill, 3);
    }
    const row = over(primary, shares.selectedRow, surface);
    for (const text of ["foreground", "muted-foreground", "primary"]) {
      ask(`${text} in a selected row on ${name}`, at(text), row, 4.5);
    }
    const band = over(ink, shares.chartBand, surface);
    for (let n = 1; n <= 12; n += 1) ask(`chart-${n} on ${name}'s band`, at(`chart-${n}`), band, 3);
  }
  const still = over(primary, shares.stillProgress, muted);
  for (const name of ["muted", "background", "card", "popover"]) {
    ask(`still progress on ${name}`, still, at(name), 3);
    ask(`glow-1 as text on ${name}`, inked("glow-1", glowInText[0]), at(name), 4.5);
    ask(`glow-2 as text on ${name}`, inked("glow-2", glowInText[1]), at(name), 4.5);
  }
  for (const [index, share] of glowUnderText[mode].entries()) {
    const glow = at(`glow-${index + 1}`);
    const small = at("muted-foreground");
    ask(`small print over glow-${index + 1}`, small, over(glow, share, at("background")), 4.5);
    ask(
      `small print in a card, glow-${index + 1}`,
      small,
      over(glow, GLOW_ON_CARD, at("card")),
      4.5,
    );
  }
  ask("a string in a code block", inked("glow-2", 0.6), muted, 4.5);
  return all;
}

const shortfalls = (palette: Palette, mode: Mode) =>
  measure(palette, mode)
    .filter(({ ratio, least }) => !(ratio >= least))
    .map(({ what, ratio }) => `${what} is ${ratio.toFixed(3)}`);

/** Whether the sentence about the colour is true. */
function lies({ use, ...theme }: Theme, mode: Mode, hex: string): string[] {
  const { button, glow } = use[mode];
  const shown = (name: string) => formatHex(parsed(oklchCss(theme[mode][name] ?? [0, 0, 0])));
  const wrong: string[] = [];
  if ((shown("primary") === hex) !== (button === "exact")) wrong.push("the note on the button");
  const first = parsed(shown("glow-1") as string);
  const away = distance(first, parsed(hex));
  const held =
    glow === "glow-1" || glow === "glow-3"
      ? shown(glow) === hex
      : glow === "close"
        ? away < 0.052
        : toOklch(first).c <= toOklch(parsed(hex)).c + 0.002 || away >= 0.05;
  if (!held) wrong.push("the note on the glow");
  return wrong;
}

describe("a theme from one colour", () => {
  it("keeps every promise for every colour", () => {
    const broken: string[] = [];
    for (const hex of inputs) {
      const theme = makeTheme(hex);
      for (const mode of modes) {
        const palette = theme[mode];
        for (const line of [...shortfalls(palette, mode), ...lies(theme, mode, hex)]) {
          broken.push(`${hex} ${mode}: ${line}`);
        }
        for (const [name, color] of Object.entries(palette)) {
          const { r, g, b } = toRgb(parsed(oklchCss(color)));
          // The colours for success and errors are our own theme's, as they stand there.
          if (/^(?:destructive|success|warning|info)/.test(name)) continue;
          if ([r, g, b].some((v) => !(v > -1 / 510 && v < 1 + 1 / 510))) {
            broken.push(`${hex} ${mode}: ${name} is outside sRGB`);
          }
        }
        const series = [1, 2, 3, 4, 5].map((n) =>
          parsed(oklchCss(palette[`chart-${n}`] ?? [0, 0, 0])),
        );
        for (const [i, a] of series.entries()) {
          for (const b of series.slice(i + 1)) {
            if (distance(a, b) < 0.11) broken.push(`${hex} ${mode}: two chart colours are alike`);
          }
        }
      }
    }
    expect(broken).toEqual([]);
  }, 60_000);

  // The library mixes the colour of a hovered or pressed control from the theme's.
  it("holds what the library mixes from it as the library's own themes do", () => {
    const groups = loadGroups();
    const block = (values: Readonly<Record<string, string>>) =>
      `{${Object.entries(values)
        .map(([name, value]) => `--${name}: ${value};`)
        .join("")}}`;
    const sheets = Object.fromEntries(
      inputs
        .filter((_, i) => i % 15 === 0)
        .map((brand) => {
          const { light, dark } = valuesOf({ ...defaultSettings, brand });
          return [brand, `:root ${block(light)} .dark ${block(dark)}`];
        }),
    );
    const weak = looksOf(groups, sheets)
      .filter(({ name }) => name.startsWith("#"))
      .flatMap(({ name, values }) => weakPairs(groups, values).map((line) => `${name}: ${line}`));
    expect(weak).toEqual([]);
  });

  it("gives our own theme back for its own colour", () => {
    const theme = makeTheme(defaultSettings.brand);
    for (const mode of modes) {
      const own = paletteOf(ownTheme, mode);
      expect(Object.keys(theme[mode])).toEqual(Object.keys(own));
      for (const [name, color] of Object.entries(own)) {
        const both = [color, theme[mode][name] ?? [0, 0, 0]].map((c) => rgb(parsed(oklchCss(c))));
        // A handful of ours lie outside sRGB. What a screen makes of them is this close.
        const away = distance(both[0] as Color, both[1] as Color);
        expect(away, `${mode} ${name}`).toBeLessThan(0.02);
      }
    }
  });

  it("starts from the theme we ship", () => {
    const { primary, radius } = ownTheme.light;
    expect(formatHex(rgb(parsed(primary ?? "")))).toBe(defaultSettings.brand);
    expect(`${defaultSettings.radius}rem`).toBe(radius);
  });

  it("takes five of the seven starting colours as they are", () => {
    const buttons = starters.map(({ name, hex }) => [name, makeTheme(hex).use.light.button]);
    expect(Object.fromEntries(buttons)).toEqual({
      ...{ Cobalt: "exact", Violet: "exact", Rose: "exact", Orange: "deeper", Lemon: "deeper" },
      ...{ Fern: "exact", Ink: "exact" },
    });
  });

  it("handles the ends of the scale", () => {
    const [ink, snow, grey, lemon] = ["#111111", "#fafafa", "#808080", "#e6ff00"].map((hex) =>
      makeTheme(hex),
    ) as [Theme, Theme, Theme, Theme];
    expect(ink.dark.primary).toEqual([0.93, 0, 0]);
    expect(ink.use.light.button).toBe("exact");
    expect(snow.light.primary[0]).toBe(0.25);
    expect(snow.use.dark.button).toBe("exact");
    expect([grey.light.primary[0], grey.dark.primary[0]]).toEqual([0.25, 0.93]);
    expect(lemon.light.primary).toEqual([0.489, 0.1, 89.1]);
    expect(lemon.use).toMatchObject({ light: { glow: "glow-3" }, dark: { button: "exact" } });
  });

  it("knows how strongly Beams shines under text", () => {
    const beams = readFileSync(join(ui, "components/effects/beams.tsx"), "utf8");
    const mixes = [
      ...beams.matchAll(
        /--glowyx-beams-mix-(\d):calc\((\d+)%_([+-])_(\d+)%_\*_var\(--glow-dark,0\)\)/g,
      ),
    ];
    expect(mixes).toHaveLength(3);
    for (const [, n, light, sign, more] of mixes) {
      const index = (Number(n) - 1) as 0 | 1 | 2;
      const dark = Number(light) + (sign === "+" ? 1 : -1) * Number(more);
      expect(Number(light) / 100).toBeLessThanOrEqual(glowUnderText.light[index]);
      expect(dark / 100).toBeLessThanOrEqual(glowUnderText.dark[index]);
    }
  });

  it("says what became of the colour", () => {
    const said = (hex: string) => explain(makeTheme(hex));
    expect(said("#2351de")).toBe(
      "Buttons are the colour you chose in light mode, and a lighter shade of it in dark mode so their text can be read.",
    );
    expect(said("#e6ff00")).toBe(
      "Your colour is too light to read as text on white, so light mode's buttons and links use a deeper shade of it, and its glows keep the one you chose. Dark mode's buttons are exactly your colour.",
    );
    expect(said("#8b5cf6")).toBe(
      "Text needs more contrast than your colour gives, so buttons and links use a deeper shade in light mode and a lighter one in dark, and light mode's glows stay close to the one you chose.",
    );
    expect(said("#ff00ee")).toMatch(/are a quieter version of it\.$/);
    expect(said("#808080")).toMatch(
      / A grey has no hue to build on, so the glows are greys too, and the charts keep the Glowyx hues\.$/,
    );
    expect(said("#dd1111")).toMatch(
      / It is close to the red of a destructive button, so let the words say which button deletes\.$/,
    );
  });
});

/** A theme as somebody might draw it: warm paper, a dark that isn't black, small corners. */
const rose = valuesOf({ ...defaultSettings, brand: "#be185d", radius: 0.5 });
/** One without room to spare: small print that only just reads, and a grey that its own pink doesn't. */
const narrow: ThemeValues = {
  light: {
    ...rose.light,
    muted: "oklch(0.88 0.01 4)",
    "muted-foreground": "oklch(0.525 0.02 4)",
  },
  dark: {
    ...rose.dark,
    muted: "oklch(0.36 0.01 4)",
    popover: "oklch(0.3 0.012 4)",
    "muted-foreground": "oklch(0.7 0.015 4)",
  },
};
const written = existsSync(join(ui, "themes"))
  ? // Presets, modes and styles lie beside them, and have no colours to start from.
    readdirSync(join(ui, "themes")).filter((file) => /^theme-.*\.css$/.test(file))
  : [];
const starts: [string, ThemeValues][] = [
  ["rose", rose],
  ["a narrow one", narrow],
  ...written.map((file): [string, ThemeValues] => [
    file,
    readThemeCss(readFileSync(join(ui, "themes", file), "utf8"), file),
  ]),
];

describe("a theme on the surfaces of another", () => {
  it.each(starts)("keeps what %s keeps, whatever the colour", (_, start) => {
    const broken: string[] = [];
    for (const hex of ["#2351de", "#e6ff00", "#f97316", "#166534", "#111111", "#ff00ee"]) {
      const theme = makeTheme(hex, start);
      for (const mode of modes) {
        const before = paletteOf(start, mode);
        const known = new Set(shortfalls(before, mode).map((line) => line.split(" is ")[0]));
        for (const line of shortfalls(theme[mode], mode)) {
          if (!known.has(line.split(" is ")[0])) broken.push(`${hex} ${mode}: ${line}`);
        }
        for (const name of ["background", "card", "foreground", "accent", "glow-2"]) {
          expect(theme[mode][name], name).toEqual(before[name]);
        }
      }
    }
    expect(broken).toEqual([]);
  });

  it("changes the brand and nothing else", () => {
    const settings = { ...defaultSettings, brand: "#166534" };
    const { light, dark } = valuesOf(settings, rose);
    const changed = (now: Record<string, string>, before: Record<string, string>) =>
      Object.keys(now).filter((name) => now[name] !== before[name]);
    const brand = /^(?:primary|ring|glow-1|chart-(?:on-)?\d)/;
    expect(changed(light, rose.light).filter((name) => !brand.test(name))).toEqual([]);
    expect(changed(dark, rose.dark).filter((name) => !brand.test(name))).toEqual([]);
    expect(light.radius).toBe("0.5rem");
  });
});

describe("a theme to wear", () => {
  it("is ours when nothing was changed, whatever the font", () => {
    expect(themeOf(defaultSettings)).toEqual({ id: "theme", title: "Glowyx theme", css: "" });
    expect(themeOf({ ...defaultSettings, font: "font-onest" }).id).toBe("theme");
  });

  it("holds every value of ours, the shadows in its own ink", () => {
    const made = themeOf({ ...defaultSettings, brand: "#166534", radius: 0.5 });
    expect(made.id).toBe("custom:c=166534&r=0.5");
    const names = (css: string) => new Set(css.match(/--[\w-]+(?=:)/g));
    const all = [...Object.keys(ownTheme.light), ...Object.keys(ownTheme.dark)];
    expect(names(made.css)).toEqual(new Set(all.map((name) => `--${name}`)));
    expect(made.css).toContain("--radius:0.5rem");
    const ink = /--foreground:oklch\(([^)]+)\)/.exec(made.css)?.[1];
    expect(made.css).toContain(`--overlay:oklch(${ink} / 0.22)`);
    expect(readOklch(`oklch(${ink})`)?.[2]).toBeCloseTo(152, -1);
  });

  it("is the theme it starts from, and what was changed after it", () => {
    const start = {
      theme: { id: "theme-rose", title: "Rose", css: "html:root{--a:1}" },
      values: rose,
    };
    // The site has no such theme today, so the settings begin at our own.
    const made = themeOf({ ...defaultSettings, brand: "#166534" }, start);
    expect(made.title).toBe("Your Rose");
    expect(made.css).toMatch(/^html:root\{--a:1\}html:root,[^{]+\{--primary:/);
    expect(made.css).not.toContain("--background:");
  });
});
