/**
 * Which colours of a theme meet, and how much contrast each meeting needs. The library's own test of
 * its themes (packages/ui/src/styles/tokens.test.ts) asks for the same; pairs.test.ts compares.
 * Plain Node reads this file too.
 */
import { contrast, oklchToRgb, readOklch } from "./color.ts";

/** Words on what they stand on: 4.5:1. */
export const textPairs = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["destructive-foreground", "destructive"],
  ["success-foreground", "success"],
  ["warning-foreground", "warning"],
  ["info-foreground", "info"],
  ["foreground", "muted"],
  ["popover-foreground", "muted"],
  ["muted-foreground", "background"],
  ["muted-foreground", "card"],
  ["muted-foreground", "popover"],
  ["muted-foreground", "muted"],
  ["destructive", "background"],
  ["destructive", "card"],
  ["destructive", "popover"],
  ["destructive", "muted"],
] as const;

/** Links, which the primary colour writes. Our own theme and those of the maker hold these at 4.5:1 too. */
export const linkPairs = [
  ["primary", "background"],
  ["primary", "card"],
  ["primary", "popover"],
  ["primary", "muted"],
] as const;

const surfaces = ["background", "card", "popover"] as const;

const steps = (kind: string, count: number) =>
  Array.from({ length: count }, (_, i) => [kind, i + 1] as const);

/** The words on a chart's own colours, 4.5:1: black or white, whichever reads better. */
export const chartTextPairs = [
  ...steps("chart", 12),
  ...steps("chart-scale", 7),
  ...steps("chart-diverging", 7),
].map(([kind, step]) => [`${kind}-on-${step}`, `${kind}-${step}`] as const);

/** What marks a control, its state or a value in a chart: 3:1. */
export const edgePairs = [
  ...(["primary", "ring", "input", "destructive"] as const).flatMap((mark) =>
    surfaces.map((surface) => [mark, surface] as const),
  ),
  ["ring", "muted"],
  ["primary", "muted"],
  ...steps("chart", 12).flatMap(([kind, step]) =>
    surfaces.map((surface) => [`${kind}-${step}`, surface] as const),
  ),
] as const;

/** How much of one colour lies over another while a control is hovered, pressed or selected. */
export const shares = {
  /** Button: the fill over the page under the pointer, then the text colour over that in a press. */
  hovered: 0.9,
  pressed: 0.2,
  /** A link button's press, and an icon link's over its own fill of `muted`. */
  pressedLink: 0.1,
  hoveredIconLink: 0.8,
  pressedIconLink: 0.08,
  /** A pressed toggle's fill of `primary`: at rest, under the pointer, held down. */
  pressedToggle: [0.1, 0.15, 0.2],
  selectedRow: 0.12,
  /** Progress without a value, standing still. */
  stillProgress: 0.7,
  /** The band behind a bar chart's active category. */
  chartBand: 0.02,
} as const;

export interface PairContrast {
  /** "muted-foreground on card". */
  name: string;
  mark: string;
  surface: string;
  /** From 1 to 21. */
  ratio: number;
  least: 4.5 | 3;
}

const measured = (
  tokens: Readonly<Record<string, string>>,
  pairs: readonly (readonly [string, string])[],
  least: 4.5 | 3,
): PairContrast[] =>
  pairs.flatMap((pair) => {
    const [mark, surface] = pair;
    const [top, under] = pair.map((name) => readOklch(tokens[`--${name}`]));
    if (!top || !under) return [];
    const ratio = contrast(oklchToRgb(top), oklchToRgb(under));
    return [{ name: `${mark} on ${surface}`, mark, surface, ratio, least }];
  });

/**
 * The contrast of each pair in one mode, from its values by name: `{ "--primary": "oklch(…)" }`.
 * A pair whose colours aren't both written as `oklch(…)` is left out. So are the words on a chart's
 * colours: no colour in the middle has a text that stands out much more than 4.5:1.
 */
export const pairsOf = (tokens: Readonly<Record<string, string>>): PairContrast[] => [
  ...measured(tokens, textPairs, 4.5),
  ...measured(tokens, edgePairs, 3),
];

/** A mode's variables, each with the value it has there. */
export const inMode = (
  { light, dark }: Readonly<Record<"light" | "dark", Readonly<Record<string, string>>>>,
  mode: "light" | "dark",
) => (mode === "dark" ? { ...light, ...dark } : light);

/** The words with the least contrast in a theme: what holds for them holds for all of its text. */
export function closestPair(
  values: Readonly<Record<"light" | "dark", Readonly<Record<string, string>>>>,
): PairContrast & { mode: "light" | "dark" } {
  const all = (["light", "dark"] as const).flatMap((mode) => {
    const named = Object.entries(inMode(values, mode)).map(([name, value]) => [`--${name}`, value]);
    return measured(Object.fromEntries(named), [...textPairs, ...chartTextPairs], 4.5).map(
      (pair) => ({ ...pair, mode }),
    );
  });
  return all.reduce((closest, pair) => (pair.ratio < closest.ratio ? pair : closest));
}

/** A ratio as it may be printed next to "or better": cut, never rounded up. */
export const ratioText = (ratio: number) => (Math.floor(ratio * 100) / 100).toFixed(2);
