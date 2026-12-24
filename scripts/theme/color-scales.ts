/**
 * Twenty-four families of colour in twelve steps, by day and by night, worked out from a hue, a strength
 * and the colour of the solid step. `node scripts/theme/color-scales.ts` writes them into
 * packages/ui/src/styles/colors, a file for each family, so that nobody loads what they don't use.
 *
 * Each step has a job, the same in every family and in both modes:
 *
 *  1 the page           4 its hover               7 a stronger line       10 the solid one's hover
 *  2 a quiet surface    5 pressed or chosen       8 the edge of a control 11 text
 *  3 a fill             6 a line                  9 a solid fill          12 strong text
 *
 * All families have the same lightness at the same step, so one can stand for the other. Where a rule
 * needs it a step moves, .002 at a time: 8 until it has 3:1 on 1 and 2, 11 until it has 4.5:1 on 1 to 5,
 * 12 until it has 7:1 there.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { type Color, inGamut, oklch, parse, rgb, wcagContrast } from "culori";
import { type ColorFamily, colorFamilies } from "../../packages/ui/src/lib/color-scales.ts";
import { repo } from "../items/load.ts";
import { textOn } from "./chart-text.ts";
import type { Mode } from "./tokens.ts";
import { selectors } from "./write-css.ts";

const STYLES = "packages/ui/src/styles";
export const COLORS = `${STYLES}/colors`;

/** The hue, how strong the family is, and the lightness of its solid step. */
const recipes: Readonly<
  Record<ColorFamily, readonly [hue: number, chroma: number, solid: number]>
> = {
  gray: [0, 0, 0.55],
  slate: [250, 0.03, 0.55],
  heather: [305, 0.022, 0.55],
  sage: [155, 0.022, 0.55],
  sand: [85, 0.024, 0.55],
  clay: [45, 0.03, 0.55],
  red: [25, 0.21, 0.58],
  vermilion: [37, 0.19, 0.624],
  orange: [52, 0.17, 0.72],
  amber: [72, 0.165, 0.8],
  yellow: [95, 0.175, 0.88],
  lime: [122, 0.19, 0.84],
  green: [146, 0.16, 0.62],
  emerald: [162, 0.13, 0.62],
  teal: [188, 0.105, 0.62],
  cyan: [212, 0.12, 0.7],
  sky: [233, 0.13, 0.72],
  blue: [252, 0.167, 0.56],
  cobalt: [265, 0.22, 0.52],
  indigo: [278, 0.2, 0.52],
  violet: [294, 0.21, 0.55],
  purple: [310, 0.21, 0.56],
  magenta: [338, 0.22, 0.58],
  rose: [8, 0.2, 0.584],
};

/** The lightness of each step but the solid two, and how much of the family's strength it has. */
const curves: Readonly<Record<Mode, Readonly<Record<number, readonly [number, number]>>>> = {
  light: {
    1: [0.99, 0.025],
    2: [0.975, 0.07],
    3: [0.95, 0.17],
    4: [0.925, 0.275],
    5: [0.895, 0.375],
    6: [0.85, 0.455],
    7: [0.78, 0.575],
    8: [0.65, 0.85],
    11: [0.5, 0.9],
    12: [0.3, 0.45],
  },
  dark: {
    1: [0.17, 0.14],
    2: [0.2, 0.175],
    3: [0.245, 0.3],
    4: [0.285, 0.4],
    5: [0.33, 0.475],
    6: [0.385, 0.52],
    7: [0.46, 0.6],
    8: [0.56, 0.75],
    11: [0.8, 0.75],
    12: [0.95, 0.25],
  },
};

/** What a step has to have against others. */
const rules = [
  { step: 8, on: [1, 2], ratio: 3 },
  { step: 11, on: [1, 2, 3, 4, 5], ratio: 4.5 },
  { step: 12, on: [1, 2, 3, 4, 5], ratio: 7 },
] as const;

const inside = inGamut("rgb");
const short = (x: number, digits = 3) => String(Number(x.toFixed(digits)));

/** The colour, as strong as it was asked for or as a screen can show. */
function shade(l: number, chroma: number, hue: number): string {
  for (let c = Number(chroma.toFixed(3)); c > 0; c -= 0.001) {
    const text = `oklch(${short(l)} ${short(c)} ${hue})`;
    if (inside(text)) return text;
  }
  return `oklch(${short(l)} 0 0)`;
}

/** The solid step under the pointer: away from its label where the label still reads, else towards it. */
function solidHover([hue, chroma, l]: readonly [number, number, number], mode: Mode, on: string) {
  const [lighter, darker] = [shade(l + 0.05, chroma, hue), shade(l - 0.05, chroma, hue)];
  const [first, second] = mode === "light" ? [darker, lighter] : [lighter, darker];
  return wcagContrast(on, first) >= 4.5 ? first : second;
}

export interface Scale {
  /** Step 1 first. */
  steps: readonly string[];
  /** Each step as a transparent film over step 1. */
  films: readonly string[];
  /** The text on steps 9 and 10. */
  on: string;
}

function stepsOf(family: ColorFamily, mode: Mode): Omit<Scale, "films"> {
  const recipe = recipes[family];
  const [hue, chroma, solid] = recipe;
  const curve = curves[mode];
  const found: Record<number, string> = {};
  for (const [step, [l, share]] of Object.entries(curve)) {
    found[Number(step)] = shade(l, chroma * share, hue);
  }
  for (const { step, on, ratio } of rules) {
    const [start = 0, share = 0] = curve[step] ?? [];
    const enough = (color = "") =>
      on.every((under) => wcagContrast(color, found[under] ?? "") >= ratio);
    for (let l = start; !enough(found[step]); l += mode === "light" ? -0.002 : 0.002) {
      if (l < 0 || l > 1) throw new Error(`${family} has no step ${step} by ${mode}`);
      found[step] = shade(l, chroma * share, hue);
    }
  }
  found[9] = shade(solid, chroma, hue);
  const on = textOn(found[9]);
  found[10] = solidHover(recipe, mode, on);
  return { steps: Array.from({ length: 12 }, (_, i) => found[i + 1] ?? ""), on };
}

type Channels = readonly [number, number, number];

function channels(color: string | Color): Channels {
  const { r, g, b } = rgb(color) ?? { r: 0, g: 0, b: 0 };
  return [r, g, b];
}

/** What a film gives on a ground, as a browser blends the two: in sRGB. */
export function onGround(film: string, ground: string): Channels {
  const under = channels(ground);
  const alpha = parse(film)?.alpha ?? 1;
  return channels(film).map(
    (x, i) => x * alpha + (under[i] ?? 0) * (1 - alpha),
  ) as unknown as Channels;
}

const isSeen = (a: Channels, b: Channels) =>
  a.every((x, i) => Math.abs(x - (b[i] ?? 0)) <= 0.5 / 255);

/**
 * The thinnest film over `ground` that looks like `color`, to within half a step of 255. The thinner, the
 * more it takes on of whatever else it is laid on.
 */
export function filmOf(color: string, ground: string): string {
  const [wanted, under] = [channels(color), channels(ground)];
  if (isSeen(wanted, under)) return "transparent";
  for (let part = 1; part <= 1000; part += 1) {
    const alpha = part / 1000;
    const paint = wanted.map((x, i) => (x - (under[i] ?? 0) * (1 - alpha)) / alpha);
    if (paint.some((x) => x < -0.5 / 255 / alpha || x > 1 + 0.5 / 255 / alpha)) continue;
    const [r = 0, g = 0, b = 0] = paint.map((x) => Math.min(Math.max(x, 0), 1));
    for (const digits of [2, 3, 4]) {
      const film = filmText({ mode: "rgb", r, g, b }, alpha, digits);
      if (film && isSeen(onGround(film, ground), wanted)) return film;
    }
  }
  return color;
}

/** Written with so many digits, and a little paler where the rounding left sRGB. */
function filmText(color: Color, alpha: number, digits: number): string | undefined {
  const { l, c, h = 0 } = oklch(color);
  const least = 10 ** -digits;
  for (let less = 0; less < 4; less += 1) {
    const strength = Math.max(c - less * least, 0);
    const parts =
      strength < 0.0005
        ? `${short(l, digits)} 0 0`
        : `${short(l, digits)} ${short(strength, Math.max(digits, 3))} ${short(h, digits - 2)}`;
    if (inside(`oklch(${parts})`)) return `oklch(${parts} / ${short(alpha)})`;
  }
  return undefined;
}

/** A family by day or by night. */
export function scaleOf(family: ColorFamily, mode: Mode): Scale {
  const { steps, on } = stepsOf(family, mode);
  return { steps, films: steps.map((step) => filmOf(step, steps[0] ?? "")), on };
}

/** The alphas of the white and the black films, which are the same by day and by night. */
const alphas = [0.03, 0.06, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
const plain = { white: "oklch(1 0 0", black: "oklch(0 0 0" } as const;

const rule = (selector: readonly string[], values: Readonly<Record<string, string>>) =>
  `  ${selector.join(",\n  ")} {\n${Object.entries(values)
    .map(([name, value]) => `    --glowyx-${name}: ${value};\n`)
    .join("")}  }\n`;

/** Tailwind's classes, `bg-teal-3`. A browser without Tailwind passes over the block. */
const classes = (names: readonly string[]) =>
  `@theme default inline {\n${names.map((name) => `  --color-${name}: var(--glowyx-${name});\n`).join("")}}\n`;

const WRITTEN = "Written by `node scripts/theme/color-scales.ts`. Don't edit it.";

function familyCss(family: ColorFamily): string {
  const values = (mode: Mode) => {
    const { steps, films, on } = scaleOf(family, mode);
    return Object.fromEntries([
      ...steps.map((step, i) => [`${family}-${i + 1}`, step] as const),
      ...films.map((film, i) => [`${family}-a${i + 1}`, film] as const),
      [`${family}-on`, on],
    ]);
  };
  const [light, dark] = [values("light"), values("dark")];
  // The text on the solid step is the same in both modes for most.
  const changed = Object.fromEntries(
    Object.entries(dark).filter(([name, value]) => light[name] !== value),
  );
  return `/* ${WRITTEN} */
@layer theme {
${rule(selectors.light, light)}
${rule(selectors.dark, changed)}}

${classes(Object.keys(light))}`;
}

function plainCss(name: keyof typeof plain): string {
  const films = Object.fromEntries(
    alphas.map((alpha, i) => [`${name}-a${i + 1}`, `${plain[name]} / ${alpha})`]),
  );
  return `/* ${WRITTEN} */
@layer theme {
${rule([":host", ":root"], films)}}

${classes(Object.keys(films))}`;
}

/** Every file of the scales, by its path from src/styles. */
export function colorSheets(): Record<string, string> {
  const names = [...colorFamilies, "white", "black"] as const;
  return {
    "colors.css": `/*
 * All colour scales. An app that uses a few of them takes their own files instead:
 * \`@import "glowyx-ui/colors/teal.css";\`.
 *
 * ${WRITTEN}
 */
${names.map((name) => `@import "./colors/${name}.css";\n`).join("")}`,
    ...Object.fromEntries(
      colorFamilies.map((family) => [`colors/${family}.css`, familyCss(family)]),
    ),
    "colors/white.css": plainCss("white"),
    "colors/black.css": plainCss("black"),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  mkdirSync(join(repo, COLORS), { recursive: true });
  for (const [path, css] of Object.entries(colorSheets())) {
    writeFileSync(join(repo, STYLES, path), css);
  }
  console.log(`wrote ${COLORS}`);
}
