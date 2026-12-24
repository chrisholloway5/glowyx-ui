import { type AnyColor, contrastRatio, convertColor, parseColor } from "./color-math.js";
import { type ThemePair, themePairs } from "./token-source.js";

/**
 * What the colour is for: `text`; `large` text, from 24px or from 19px in bold; or an `edge`, which is
 * any line, mark or icon that somebody has to see to understand the page.
 */
export type ContrastUse = "text" | "large" | "edge";

export interface PairResult {
  /** WCAG's contrast ratio, from 1 to 21. */
  ratio: number;
  /** What the ratio is enough for as text: AAA from 7, AA from 4.5, and large text only from 3. */
  level: "AAA" | "AA" | "AA large" | "fail";
  /** Lightness contrast by the APCA formula, from -108 to 106. Below zero is light on dark. */
  lc: number;
  /** Whether it reads well by the second measure too: 60 for text, 45 for large text, 30 for an edge. */
  reads: boolean;
  /** Whether the ratio is enough for this use, which is what laws and audits ask for. */
  passes: boolean;
}

export interface ThemePairResult extends PairResult, ThemePair {}

/** A theme's values by the name of the variable, with its dashes or without. */
export interface CheckedTheme {
  /** Its light mode, and what is the same in both. */
  light: Readonly<Record<string, string>>;
  /** What its dark mode changes. */
  dark: Readonly<Record<string, string>>;
}

const least = { text: 4.5, large: 3, edge: 3 } as const;
const leastLc = { text: 60, large: 45, edge: 30 } as const;

type Channels = readonly [number, number, number];

/** The channels as they are seen on `below`. */
function seen(color: AnyColor, below: Channels): Channels {
  const { r, g, b, alpha } = convertColor(color, "rgb");
  return [
    r * alpha + below[0] * (1 - alpha),
    g * alpha + below[1] * (1 - alpha),
    b * alpha + below[2] * (1 - alpha),
  ];
}

/** APCA's own estimate of how light a screen shows a colour, with its lift for what is nearly black. */
function lightness([r, g, b]: Channels): number {
  const y =
    0.2126729 * (r / 255) ** 2.4 + 0.7151522 * (g / 255) ** 2.4 + 0.072175 * (b / 255) ** 2.4;
  // biome-ignore lint/suspicious/noApproximativeNumericConstant: the formula's own number, not a root
  return y < 0.022 ? y + (0.022 - y) ** 1.414 : y;
}

/** The published formula, APCA-W3 0.1.9: https://github.com/Myndex/apca-w3 */
function lightnessContrast(text: Channels, surface: Channels): number {
  const [ink, paper] = [lightness(text), lightness(surface)];
  if (Math.abs(ink - paper) < 0.0005) return 0;
  const contrast =
    paper > ink ? (paper ** 0.56 - ink ** 0.57) * 1.14 : (paper ** 0.65 - ink ** 0.62) * 1.14;
  if (Math.abs(contrast) < 0.1) return 0;
  return (contrast - Math.sign(contrast) * 0.027) * 100;
}

/**
 * Measures a text, or a line, on a surface. The ratio of WCAG decides. The second measure, APCA's, finds
 * what the ratio flatters: dim text on black passes at 4.6 and is still hard to read.
 *
 * Takes what `parseColor` reads: hex, `rgb()`, `hsl()`, `oklch()` and names. A see-through colour is
 * laid over the surface first, and a see-through surface over white. A text that is no colour, such as
 * `var(--primary)`, fails with a ratio of 1.
 */
export function checkPair(text: string, surface: string, use: ContrastUse = "text"): PairResult {
  const [ink, paper] = [parseColor(text), parseColor(surface)];
  if (!ink || !paper) return { ratio: 1, level: "fail", lc: 0, reads: false, passes: false };
  const ratio = contrastRatio(ink, paper);
  const below = seen(paper, [255, 255, 255]);
  const lc = lightnessContrast(seen(ink, below), below);
  return {
    ratio,
    level: ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA large" : "fail",
    lc,
    reads: Math.abs(lc) >= leastLc[use],
    passes: ratio >= least[use],
  };
}

/** How far a pair is from what it needs: under 1 it fails. */
const margin = ({ ratio, use }: ThemePairResult) => ratio / least[use];

/**
 * Measures every pair of `themePairs` in one mode of a theme: those that fail first, and the worst of
 * them at the top. A pair whose colours the theme doesn't both state is left out, so spread a theme that
 * states a few only over the values it goes with.
 */
export function checkTheme(theme: CheckedTheme, mode: "light" | "dark"): ThemePairResult[] {
  const values = mode === "dark" ? { ...theme.light, ...theme.dark } : theme.light;
  const stated = (name: string) => values[name] ?? values[name.slice(2)];
  return themePairs
    .flatMap((pair) => {
      const [text, surface] = [stated(pair.text), stated(pair.surface)];
      if (text === undefined || surface === undefined) return [];
      return [{ ...pair, ...checkPair(text, surface, pair.use) }];
    })
    .sort((a, b) => margin(a) - margin(b));
}
