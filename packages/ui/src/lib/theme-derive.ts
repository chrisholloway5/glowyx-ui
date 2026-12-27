/**
 * Makes every colour of a theme, for light and dark, from the one that a brand has, and checks each where it
 * is used while it does so: words at 4.5:1, edges and marks at 3:1, also on a button that is pressed, in a
 * row that is selected and over a glow.
 *
 * The numbers are the default theme's. Each hue there counts as a turn from its main colour, so the default's
 * own colour gives the default back, and another gives the theme that would have been made around it. No
 * browser is needed and nothing is remembered, so a server can make one, and a page can on each change.
 */

/** A theme's values by the name of the variable, without its dashes. What has no mode is in `light`. */
export interface ThemeValues {
  light: Record<string, string>;
  dark: Record<string, string>;
}

export interface ThemeSeed {
  /** The brand's colour: "#2351de" or "oklch(0.5 0.22 265)". For any other form, see `formatColor`. */
  primary: string;
  /**
   * The colour of the page. It belongs to the mode that it is light or dark enough for, and the surfaces of
   * the other one take on its hue. As a rule both have the main colour's hue at a whisper.
   */
  background?: string | undefined;
  /** A second colour, for `glow-2` and, as a tint with a text to go with it, for `accent`. */
  accent?: string | undefined;
  /** How much colour surfaces, lines and texts take on: 0 for pure greys, 1 as a rule, at most 4. */
  warmth?: number | undefined;
  /** The corner, in rem. */
  radius?: number | undefined;
  /**
   * A theme to start from. Only what carries the main colour is made anew then, on that theme's surfaces, and
   * its small print if the new tint would swallow it. So `background`, `accent` and `warmth` are its own.
   * Its colours are read as `oklch()`, which is what `parseTheme` gives. One in another form, or that it
   * doesn't state, is the default theme's.
   */
  from?: Readonly<Record<keyof ThemeValues, Readonly<Record<string, string>>>> | undefined;
}

/** How far a colour is from the one that was asked for, in OKLab. People begin to see it at about 0.02. */
export interface ThemeMoves {
  primary?: number | undefined;
  background?: number | undefined;
  accent?: number | undefined;
}

export interface DerivedTheme extends ThemeValues {
  /** What couldn't be kept as it was asked for, in each mode, since nobody could have read it. */
  moved: Record<keyof ThemeValues, ThemeMoves>;
}

type Mode = keyof ThemeValues;
/** Lightness 0 to 1, chroma, hue in degrees. */
type Oklch = readonly [l: number, c: number, h: number];
/** Gamma-encoded sRGB, each channel 0 to 1. */
type Rgb = readonly [r: number, g: number, b: number];

/** The default theme's colours by day and by night. The words on a chart's colours come from those. */
const defaults: Readonly<Record<string, readonly [light: string, dark: string]>> = {
  background: ["0.99 0.003 260", "0.15 0.01 265"],
  foreground: ["0.18 0.02 265", "0.97 0.004 265"],
  card: ["1 0 0", "0.19 0.012 265"],
  "card-foreground": ["0.18 0.02 265", "0.97 0.004 265"],
  popover: ["1 0 0", "0.21 0.012 265"],
  "popover-foreground": ["0.18 0.02 265", "0.97 0.004 265"],
  primary: ["0.5 0.22 265", "0.7 0.16 265"],
  "primary-foreground": ["0.99 0.004 265", "0.15 0.03 265"],
  secondary: ["0.95 0.01 265", "0.28 0.012 265"],
  "secondary-foreground": ["0.18 0.02 265", "0.97 0.004 265"],
  muted: ["0.955 0.006 265", "0.27 0.01 265"],
  "muted-foreground": ["0.47 0.02 265", "0.73 0.015 265"],
  accent: ["0.94 0.04 30", "0.3 0.06 30"],
  "accent-foreground": ["0.42 0.14 30", "0.91 0.05 30"],
  destructive: ["0.53 0.21 27", "0.67 0.2 27"],
  "destructive-foreground": ["0.99 0.004 27", "0.15 0.03 27"],
  border: ["0.9 0.008 265", "0.32 0.012 265"],
  input: ["0.65 0.015 265", "0.52 0.015 265"],
  ring: ["0.55 0.22 265", "0.7 0.16 265"],
  success: ["0.5 0.13 150", "0.75 0.15 150"],
  "success-foreground": ["0.99 0.004 150", "0.18 0.04 150"],
  warning: ["0.84 0.16 85", "0.85 0.15 85"],
  "warning-foreground": ["0.26 0.05 70", "0.24 0.05 70"],
  info: ["0.5 0.14 230", "0.73 0.12 230"],
  "info-foreground": ["0.99 0.004 230", "0.17 0.03 230"],
  "glow-1": ["0.58 0.22 265", "0.7 0.18 265"],
  "glow-2": ["0.7 0.19 30", "0.76 0.16 30"],
  "glow-3": ["0.87 0.16 95", "0.88 0.15 95"],
  "chart-1": ["0.5 0.22 265", "0.7 0.16 265"],
  "chart-2": ["0.59 0.17 38", "0.72 0.15 38"],
  "chart-3": ["0.65 0.13 82", "0.87 0.14 90"],
  "chart-4": ["0.6 0.09 195", "0.8 0.1 190"],
  "chart-5": ["0.42 0.14 330", "0.6 0.15 330"],
  "chart-6": ["0.41 0.15 20", "0.58 0.15 20"],
  "chart-7": ["0.585 0.132 160", "0.58 0.136 60"],
  "chart-8": ["0.66 0.15 280", "0.68 0.097 0"],
  "chart-9": ["0.41 0.128 40", "0.855 0.081 40"],
  "chart-10": ["0.36 0.145 0", "0.73 0.15 100"],
  "chart-11": ["0.61 0.15 20", "0.58 0.15 0"],
  "chart-12": ["0.56 0.101 220", "0.83 0.124 220"],
  "chart-scale-1": ["0.94 0.028 265", "0.302 0.082 265"],
  "chart-scale-2": ["0.838 0.079 265", "0.402 0.116 265"],
  "chart-scale-3": ["0.737 0.135 265", "0.501 0.14 265"],
  "chart-scale-4": ["0.635 0.178 265", "0.601 0.15 265"],
  "chart-scale-5": ["0.533 0.175 265", "0.701 0.14 265"],
  "chart-scale-6": ["0.432 0.149 265", "0.8 0.099 265"],
  "chart-scale-7": ["0.33 0.106 265", "0.9 0.048 265"],
  "chart-diverging-1": ["0.42 0.137 38", "0.82 0.103 38"],
  "chart-diverging-2": ["0.593 0.105 38", "0.651 0.105 38"],
  "chart-diverging-3": ["0.767 0.052 38", "0.481 0.052 38"],
  "chart-diverging-4": ["0.94 0.004 265", "0.312 0.004 265"],
  "chart-diverging-5": ["0.767 0.052 265", "0.481 0.052 265"],
  "chart-diverging-6": ["0.593 0.105 265", "0.651 0.105 265"],
  "chart-diverging-7": ["0.42 0.15 265", "0.82 0.089 265"],
  "shadow-color": ["0.18 0.02 265", "0 0 0"],
};
/** What has a colour in it and is none by itself. */
const defaultRest: ThemeValues = {
  light: {
    overlay: "oklch(0.18 0.02 265 / 0.22)",
    "popup-shadow": "0 12px 32px oklch(0.18 0.02 265 / 0.2)",
    radius: "1rem",
  },
  dark: { overlay: "oklch(0 0 0 / 0.6)", "popup-shadow": "0 12px 32px oklch(0 0 0 / 0.5)" },
};

// ---- The arithmetic. Every colour is rounded as it is written before it is measured, so a check runs on the
// very numbers that people copy.

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const round = (value: number, digits: number) => Number(value.toFixed(digits));
const turned = (hue: number) => ((hue % 360) + 360) % 360;

const NUMBER = "(\\d+(?:\\.\\d+)?|\\.\\d+)";
const FORM = new RegExp(
  `^oklch\\(\\s*${NUMBER}(%?)\\s+${NUMBER}(%?)\\s+(-?)${NUMBER}(?:deg)?\\s*\\)$`,
  "i",
);

/** A colour as a theme's file writes it. `undefined` for any other text, and for a see-through one. */
function readOklch(text: string): Oklch | undefined {
  const [, l, lShare, c, cShare, minus, h] = FORM.exec(text) ?? [];
  if (l === undefined) return undefined;
  const hue = Number(`${minus}${h}`);
  return [
    Number(l) / (lShare ? 100 : 1),
    Number(c) * (cShare ? 0.004 : 1),
    hue >= 0 && hue < 360 ? hue : turned(hue),
  ];
}

const written = ([l, c, h]: Oklch) => `oklch(${l} ${c} ${h})`;

const toLab = ([l, c, h]: Oklch) =>
  [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)] as const;

// The numbers of both are Björn Ottosson's, https://bottosson.github.io/posts/oklab/
function rgbToOklch(rgb: Rgb): Oklch {
  const [r, g, b] = rgb.map(toLinear) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    Math.hypot(a, bb),
    turned((Math.atan2(bb, a) * 180) / Math.PI),
  ];
}

/** Linear-light sRGB. Under 0 and over 1 are colours that it doesn't have. */
function toChannels([light, a, b]: readonly [number, number, number]): number[] {
  const l = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (light - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** In the 256 steps that a screen gets. */
const shown = (channels: readonly number[]) =>
  channels.map(
    (v) => Math.round(toGamma(Math.min(1, Math.max(0, v))) * 255) / 255,
  ) as unknown as Rgb;
const toRgb = (color: Oklch) => shown(toChannels(toLab(color)));

const inSrgb = (color: Oklch) => toChannels(toLab(color)).every((v) => v > -0.0001 && v < 1.0001);

/** Rounded, and with only as much chroma as sRGB holds there, or each browser cuts it in a way of its own. */
function fit([l, c, h]: Oklch): Oklch {
  const [light, hue] = [round(l, 3), round(h, 1)];
  const fits = (chroma: number) => inSrgb([light, chroma, hue]);
  let low = 0;
  let high = c;
  for (let i = 0; i < 12 && !fits(high); i += 1) {
    const middle = (low + high) / 2;
    if (fits(middle)) low = middle;
    else high = middle;
  }
  const chroma = Math.floor((fits(high) ? high : low) * 1000 + 1e-6) / 1000;
  return [light, chroma, chroma === 0 ? 0 : hue];
}

/** The colour of six digits, with the fewest digits in OKLCH that give the same one back. */
function exact(hex: string): Oklch {
  const n = Number.parseInt(hex, 16);
  const rgb: Rgb = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  const [l, c, h] = rgbToOklch(rgb);
  const cut = (dl: number, dc: number, dh: number): Oklch => {
    const chroma = round(c, dc);
    return [round(l, dl), chroma, chroma === 0 ? 0 : round(h, dh)];
  };
  return (
    [cut(2, 2, 0), cut(3, 3, 1)].find(
      (color) => inSrgb(color) && toRgb(color).every((v, i) => Math.abs(v - (rgb[i] ?? 0)) < 1e-6),
    ) ?? cut(4, 5, 2)
  );
}

/** A colour of the seed, and the nearest to it that a screen has. */
interface Wished {
  asked: Oklch;
  color: Oklch;
}

function readSeed(name: string, text: string | undefined): Wished | undefined {
  if (text === undefined) return undefined;
  const plain = text.trim();
  const hex = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(plain)?.[1];
  if (hex) {
    const color = exact(hex.length === 3 ? hex.replace(/./g, "$&$&") : hex);
    return { asked: color, color };
  }
  const asked = readOklch(plain);
  if (asked && asked[0] <= 1) return { asked, color: inSrgb(asked) ? asked : fit(asked) };
  throw new TypeError(
    `deriveTheme can't read the ${name} colour "${plain.slice(0, 40)}". Write "#2351de" or "oklch(0.5 0.22 265)".`,
  );
}

/** One colour at `alpha` over another, as a browser lays them. */
const over = (top: Rgb, alpha: number, under: Rgb) =>
  top.map((v, i) => v * alpha + (under[i] ?? 0) * (1 - alpha)) as unknown as Rgb;

/** `color-mix(in oklab, a share, b)`. */
function mix(a: Oklch, share: number, b: Oklch): Rgb {
  const [x, y] = [toLab(a), toLab(b)];
  const at = (i: 0 | 1 | 2) => x[i] * share + y[i] * (1 - share);
  return shown(toChannels([at(0), at(1), at(2)]));
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map(toLinear) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

function difference(a: Oklch, b: Oklch): number {
  const [x, y] = [toLab(a), toLab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

// ---- The rules.

/** Text needs 4.5:1 and edges and marks 3:1. The hair above covers rounding in other tools. */
const TEXT = 4.55;
const EDGE = 3.03;
/** The least two chart colours may differ, in OKLab, unless the theme we start from has them closer. */
const APART = 0.12;
const WHITE: Oklch = [1, 0, 0];
const BLACK: Oklch = [0, 0, 0];
/** The hue that the default theme is built around, which a grey theme keeps for its charts. */
const OWN_HUE = 265;

/** How much of one colour the library's parts lay over another. */
const shares = {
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
  /** The most of each glow that an effect lays under text, over the page, and over a card. */
  glows: { light: [0.27, 0.3, 0.38], dark: [0.35, 0.26, 0.05] },
  glowOnCard: 0.2,
  /** The least of the first two glows in a text that is written with them. The rest is the text's colour. */
  glowInText: [0.9, 0.7],
} as const;

/** The colours that a rule below names. A theme may have more. */
type CoreName =
  | "background"
  | "foreground"
  | "card"
  | "popover"
  | "primary"
  | "primary-foreground"
  | "muted"
  | "muted-foreground"
  | "accent"
  | "accent-foreground"
  | "destructive"
  | "input"
  | "ring"
  | "glow-1"
  | "glow-2"
  | "glow-3";
type Palette = Record<CoreName, Oklch> & Record<string, Oklch>;

/** Status colours mean the same in every theme, so they don't follow the brand. */
const STATUS = /^(?:destructive|success|warning|info)(?:-|$)/;
/** What the page, and all that lies on it or divides it, is made of. */
const SURFACE = /^(?:background|card|popover|secondary|muted|accent|border|input)$/;
/** Shades of the main colour, such as a pressed button's: as far from it as in the theme it starts from. */
const SHADE = /^primary-(?!foreground$)/;
/** The colour of a chart's series, and all that a chart has a text on. */
const SERIES = /^chart-(\d+)$/;
const CHART_FILL = /^(chart(?:-scale|-diverging)?)-(\d+)$/;
const CHART_TEXT = /^(chart(?:-scale|-diverging)?)-on-(\d+)$/;

const colorsOf = (values: Readonly<Record<string, string>>) =>
  Object.fromEntries(
    Object.entries(values).flatMap(([name, value]) => {
      const color = readOklch(value);
      return color ? [[name, color]] : [];
    }),
  ) as Palette;

/** The default theme in one mode, with a place for the words on each colour of a chart. */
function defaultPalette(mode: Mode): Palette {
  const at = mode === "light" ? 0 : 1;
  const names = Object.keys(defaults);
  return Object.fromEntries([
    ...names.map((name) => [name, readOklch(`oklch(${defaults[name]?.[at]})`)]),
    ...names.flatMap((name) => {
      const [, kind, step] = CHART_FILL.exec(name) ?? [];
      return kind ? [[`${kind}-on-${step}`, WHITE]] : [];
    }),
  ]) as Palette;
}

/** Yellows turn olive as they darken. Turning them towards orange keeps them gold. */
function deepenedHue(hue: number, by: number): number {
  const yellow = Math.max(0, Math.min(1, (hue - 60) / 20, (145 - hue) / 20));
  return hue - 60 * by * yellow;
}

/** The colour itself if it passes, or else the nearest lightness of it that does, in steps of 0.005. */
function settle(start: Oklch, step: number, passes: (color: Oklch) => boolean): Oklch {
  if (passes(start)) return start;
  for (let l = start[0] + step; ; l += step) {
    const hue = step < 0 ? deepenedHue(start[2], start[0] - l) : start[2];
    const color = fit([Math.min(1, Math.max(0, l)), start[1], hue]);
    if (passes(color) || l <= 0 || l >= 1) return color;
  }
}

/** What a seed asks of one mode. */
interface Wish {
  brand: Oklch;
  /** The brand's, or the default theme's for a grey. */
  hue: number;
  /** 0 for a grey, 1 for any real colour: how much tint the companions take. */
  color: number;
  /** What surfaces, lines and texts take on. */
  quietHue: number;
  quiet: number;
  /** The page's colour, in the mode that it belongs to. */
  page: Oklch | undefined;
  accent: Oklch | undefined;
}

/** The default theme with each hue turned round to the brand's. */
function around(mode: Mode, { hue, color, quietHue, quiet }: Wish): Palette {
  /** Companions come from across the wheel, going the way round that stays clear of green. */
  const way = hue >= 145 && hue < 325 ? 1 : -1;
  return Object.fromEntries(
    Object.entries(defaultPalette(mode)).map(([name, value]) => {
      const [l, c, h] = value;
      if (STATUS.test(name)) return [name, value];
      const turn = ((h - OWN_HUE + 540) % 360) - 180;
      // Surfaces, text and lines have the brand's own hue at a whisper.
      if (c < 0.05 && Math.abs(turn) <= 10) return [name, fit([l, c * quiet, quietHue])];
      // A chart needs its hues even in a grey theme.
      const strength = name.startsWith("chart-") ? 1 : color;
      return [name, fit([l, c * strength, (hue + way * turn + 360) % 360])];
    }),
  ) as Palette;
}

/** Puts the page where the seed has it, moves the surfaces along and lets every word on them be read. */
function onPage(out: Palette, mode: Mode, { page, accent }: Wish): void {
  const light = mode === "light";
  const by = page ? page[0] - out.background[0] : 0;
  if (page) {
    for (const [name, [l, c, h]] of Object.entries(out)) {
      // By day a card stays as white as it is, on a page of any colour.
      const stays = light && l + by < l && /^(?:card|popover)$/.test(name);
      if (SURFACE.test(name) && !stays) out[name] = fit([Math.min(1, l + by), c, h]);
    }
    out.background = page;
  }
  if (accent) {
    const strength = Math.min(1, accent[1] / 0.08);
    for (const name of ["accent", "accent-foreground"] as const)
      out[name] = fit([out[name][0], out[name][1] * strength, accent[2]]);
  }
  const away = light ? -0.005 : 0.005;
  const deepen = (name: string, least: number, on: readonly string[], tint = 0) => {
    const color = out[name];
    if (!color) return;
    const ink = toRgb(out.foreground);
    const grounds = on.map((one) => over(ink, tint, toRgb(out[one] ?? color)));
    out[name] = settle(color, away, (candidate) =>
      grounds.every((ground) => contrast(toRgb(candidate), ground) >= least),
    );
  };
  const grounds = ["background", "card", "popover"];
  for (const name of ["foreground", "card-foreground", "popover-foreground", "muted-foreground"])
    deepen(name, TEXT, [...grounds, "muted"]);
  // Small print also stands in a selected row and over a glow. As dark as this, no main colour can swallow
  // it, and the glows needn't turn grey to leave it readable.
  deepen("muted-foreground", TEXT, grounds, shares.selectedRow);
  deepen("muted-foreground", TEXT, ["background"], 0.23);
  deepen("secondary-foreground", TEXT, ["secondary"]);
  deepen("accent-foreground", TEXT, ["accent"]);
  deepen("destructive", TEXT, [...grounds, "muted"]);
  deepen("input", EDGE, grounds);
}

function palette(mode: Mode, wish: Wish, start: Palette | undefined): Palette {
  const { brand, hue, color } = wish;
  const [L, C] = brand;
  const ours = around(mode, wish);
  const isAsked = wish.page || wish.accent || wish.quiet !== color || wish.quietHue !== hue;
  if (!start && isAsked) onPage(ours, mode, wish);
  const out: Palette = start
    ? { ...start, "primary-foreground": ours["primary-foreground"] }
    : { ...ours };
  /** Whether the page is light. A theme may be dark in both modes. */
  const light = out.background[0] > 0.5;
  if (start && light !== (mode === "light"))
    out["primary-foreground"] = around(light ? "light" : "dark", wish)["primary-foreground"];

  const rgb = (name: CoreName): Rgb => toRgb(out[name]);
  const surfaces = [rgb("background"), rgb("card"), rgb("popover")];
  const muted = rgb("muted");
  const text = rgb("foreground");
  let small = rgb("muted-foreground");
  const meets = (ratio: number, mark: Rgb, on: Rgb[]) =>
    on.every((s) => contrast(mark, s) >= ratio);
  /**
   * What a colour has to keep. A theme to start from has been checked by rules of its own, and what its
   * own colour doesn't keep, another one needn't either, or none would be found. So each rule is about
   * one surface: words that are hard to read on `muted` alone stay readable everywhere else. And what it
   * keeps without our hair to spare, another keeps as closely.
   */
  type Rule = (candidate: Oklch) => boolean;
  type Measure = (candidate: Oklch) => number;
  const wanted = (least: number, measures: readonly Measure[], before: Oklch | undefined): Rule => {
    const law = least === TEXT ? 4.5 : 3;
    const kept = measures.flatMap((measure) => {
      const had = before ? measure(before) : least;
      return had < law ? [] : [{ measure, need: Math.min(least, had) }];
    });
    return (candidate) => kept.every(({ measure, need }) => measure(candidate) >= need);
  };

  // Buttons, links and checked controls. The chosen colour stays if it can carry the words.
  const words = rgb("primary-foreground");
  const press = (s: Rgb) => over(text, shares.pressed, s);
  const label: Rule = (candidate) => {
    const fill = toRgb(candidate);
    const fills = [fill, ...surfaces.map((s) => over(fill, shares.hovered, s))];
    return meets(TEXT, words, [...fills, ...fills.map(press)]) && meets(EDGE, fill, surfaces);
  };
  /** The candidate, and what a share of it leaves of a surface. */
  const tinted =
    (share: number, surface: Rgb, ratio: (fill: Rgb, ground: Rgb) => number): Measure =>
    (candidate) => {
      const fill = toRgb(candidate);
      return ratio(fill, over(fill, share, surface));
    };
  const read = [
    ...[
      ...surfaces,
      muted,
      ...surfaces.flatMap((s) => [
        over(text, shares.pressedLink, s),
        over(text, shares.pressedIconLink, over(muted, shares.hoveredIconLink, s)),
      ]),
    ].map(
      (s): Measure =>
        (candidate) =>
          contrast(toRgb(candidate), s),
    ),
    ...surfaces.flatMap((s) => [
      tinted(shares.selectedRow, s, contrast),
      // On another theme's surfaces the small print gives way, below.
      ...(start ? [] : [tinted(shares.selectedRow, s, (_, ground) => contrast(small, ground))]),
      ...shares.pressedToggle.map((a) => tinted(a, s, (_, ground) => contrast(text, ground))),
    ]),
  ];
  const seen = [
    ...surfaces.flatMap((s) => shares.pressedToggle.map((a) => tinted(a, s, contrast))),
    ...[...surfaces, muted].map((s) =>
      tinted(shares.stillProgress, muted, (_, still) => contrast(still, s)),
    ),
  ];
  const reads = wanted(TEXT, read, start?.primary);
  const shows = wanted(EDGE, seen, start?.primary);
  const others: Rule = (candidate) => reads(candidate) && shows(candidate);
  const isButton: Rule = (candidate) => label(candidate) && others(candidate);

  const isExact = isButton(brand);
  if (isExact) {
    out.primary = brand;
  } else {
    // A grey goes further than a colour does, so its buttons don't look disabled.
    const from = light ? L : Math.max(L, 0.7 * color + 0.93 * (1 - color));
    const first = settle(fit([from, C, hue]), light ? -0.005 : 0.005, isButton);
    const grey = fit([first[0] * color + 0.25 * (1 - color), first[1], first[2]]);
    out.primary = light && color < 1 && isButton(grey) ? grey : first;
  }
  const primary = out.primary;
  if (start) {
    // A darker brand tints a selected row more than the theme's own did. Its small print follows, by as
    // little as will do: no colour of a button could make up for it.
    const row = (color: Oklch, s: Rgb) => over(toRgb(color), shares.selectedRow, s);
    const rows = surfaces.map((s) => {
      const had = contrast(small, row(start.primary, s));
      return { ground: row(primary, s), need: Math.min(TEXT, had) };
    });
    out["muted-foreground"] = settle(out["muted-foreground"], light ? -0.005 : 0.005, (candidate) =>
      rows.every(({ ground, need }) => contrast(toRgb(candidate), ground) >= need),
    );
    small = rgb("muted-foreground");
  }
  out["chart-1"] = primary;
  out.ring = light ? fit([primary[0] + 0.05, primary[1], primary[2]]) : primary;
  const before = start ?? defaultPalette(mode);
  for (const [name, [l, c]] of Object.entries(before)) {
    if (!SHADE.test(name)) continue;
    const chroma = before.primary[1] > 0.02 ? c / before.primary[1] : 1;
    out[name] = fit([
      Math.min(1, Math.max(0, primary[0] + l - before.primary[0])),
      primary[1] * chroma,
      primary[2],
    ]);
  }

  // The glows. Each must leave small print readable where an effect lays it under text, and two of
  // them are also what the text effects write with, a little of the text colour mixed in.
  const [background, card] = surfaces as [Rgb, Rgb];
  const underText = (index: 0 | 1 | 2): Rule =>
    wanted(
      TEXT,
      [
        tinted(shares.glows[mode][index], background, (_, ground) => contrast(small, ground)),
        tinted(shares.glowOnCard, card, (_, ground) => contrast(small, ground)),
      ],
      start?.[(["glow-1", "glow-2", "glow-3"] as const)[index]],
    );
  const asText = (index: 0 | 1): Rule =>
    wanted(
      TEXT,
      [...surfaces, muted].map(
        (s) => (candidate) => contrast(mix(candidate, shares.glowInText[index], out.foreground), s),
      ),
      start?.[(["glow-1", "glow-2"] as const)[index]],
    );

  /** A glow that does both jobs. A few saturated reds and pinks can't at any lightness, and give up chroma. */
  const write = (from: Oklch, index: 0 | 1): Oklch => {
    const under = underText(index);
    const text = asText(index);
    for (let next = from; ; ) {
      const quiet = settle(next, light ? 0.005 : -0.005, under);
      const glow = settle(quiet, light ? -0.005 : 0.005, text);
      if (under(glow) || glow[1] < 0.01) return glow;
      next = fit([from[0], next[1] * 0.9, from[2]]);
    }
  };

  // glow-1 is the chosen colour, lifted to glow if it is too dark to.
  const glows = light ? (isExact ? 0.58 : L) : 0.7;
  const first = write(L >= glows ? brand : fit([glows, C, hue]), 0);
  out["glow-1"] = first;
  if (!start) {
    out["glow-2"] = write(wish.accent ?? out["glow-2"], 1);
    // A colour too pale to write with goes where our own theme keeps its yellow: the third glow.
    const third = underText(2);
    const pale = L >= glows && first !== brand && third(brand);
    out["glow-3"] = settle(pale ? brand : out["glow-3"], light ? 0.005 : -0.005, third);
  }

  // Charts: every mark at 3:1, and no two series alike.
  const apart = light || primary[0] > 0.8 ? -0.005 : 0.005;
  const grounds = [...surfaces, ...surfaces.map((s) => over(text, shares.chartBand, s))];
  const numberOf = (name: string) => Number(SERIES.exec(name)?.[1] ?? 0);
  const series = Object.entries(before)
    .filter(([name]) => SERIES.test(name))
    .sort(([a], [b]) => numberOf(a) - numberOf(b));
  for (const [i, [name, was]] of series.entries()) {
    const from = out[name];
    if (name === "chart-1" || !from) continue;
    const others = series.slice(0, i).map(([other, had]) => ({
      color: out[other] ?? had,
      least: Math.min(APART, difference(was, had)),
    }));
    const drawn: Rule = (candidate) => meets(EDGE, toRgb(candidate), grounds);
    const free: Rule = (candidate) =>
      drawn(candidate) && others.every(({ color, least }) => difference(candidate, color) >= least);
    // The other way, if this one ends before a place is free. A mark that can't be seen helps nobody.
    out[name] =
      [apart, -apart].map((step) => settle(from, step, free)).find(free) ??
      settle(from, light ? -0.005 : 0.005, drawn);
  }
  for (const name of Object.keys(out)) {
    const [, kind, step] = CHART_TEXT.exec(name) ?? [];
    const ground = out[`${kind}-${step}`];
    if (!ground) continue;
    // Pure ones: on any colour at all, one of the two has 4.58:1 or more.
    const [white, black] = [WHITE, BLACK].map((ink) => contrast(toRgb(ink), toRgb(ground))) as [
      number,
      number,
    ];
    out[name] = white >= black ? WHITE : BLACK;
  }
  return out;
}

const same = (a: Oklch, b: Oklch) => a.every((v, i) => v === b[i]);

/**
 * The whole theme that a brand's colour makes: every colour, the shadow and the corner, for both modes.
 *
 * A brand that can't carry the words of a button gets a deeper shade by day or a lighter one by night, and
 * `moved` says how far that is, so that nobody finds out from a picture. Hand the values to `themeToCss` for a
 * stylesheet, or to `checkTheme` for a list of every pair and its contrast.
 */
export function deriveTheme(seed: ThemeSeed): DerivedTheme {
  const { from, radius } = seed;
  const primary = readSeed("primary", seed.primary) as Wished;
  const page = readSeed("background", seed.background);
  const accent = readSeed("accent", seed.accent);
  const brand = primary.color;
  const hue = brand[1] < 0.02 ? OWN_HUE : brand[2];
  const color = Math.min(1, brand[1] / 0.08);
  const warmth = Math.min(4, Math.max(0, seed.warmth ?? 1)) || 0;
  // A page with a tint gives the other surfaces its hue, and they are as grey as a page without one.
  const tint = page && page.color[1] >= 0.002 ? page.color[2] : undefined;
  const wish: Omit<Wish, "page"> = {
    ...{ brand, hue, color, accent: accent?.color },
    quietHue: tint ?? hue,
    quiet: (page ? (tint === undefined ? 0 : 1) : color) * warmth,
  };

  const made: DerivedTheme = { light: {}, dark: {}, moved: { light: {}, dark: {} } };
  /** The text's colour by day, whose numbers a shadow has written out in it. */
  let ink = "";
  for (const mode of ["light", "dark"] as const) {
    const isHere = !from && page && page.asked[0] > 0.5 === (mode === "light");
    // On a page in the middle neither black nor white would leave room for a second colour.
    const [low, high] = mode === "light" ? [0.9, 1] : [0, 0.25];
    const [l = 0, c = 0, h = 0] = page?.color ?? [];
    const near: Oklch = l >= low && l <= high ? [l, c, h] : fit([l < low ? low : high, c, h]);
    // What a theme to start from doesn't state is the default's there as well.
    const start = from && {
      ...defaultPalette(mode),
      ...colorsOf(mode === "dark" ? { ...from.light, ...from.dark } : from.light),
    };
    const colors = palette(mode, { ...wish, page: isHere ? near : undefined }, start);
    ink ||= colors.foreground.join(" ");

    const values = made[mode];
    const stated = (from ?? defaultRest)[mode];
    for (const [name, value] of Object.entries(stated))
      values[name] = value.replace(`oklch(${defaults.foreground?.[0]} /`, `oklch(${ink} /`);
    for (const [name, value] of Object.entries(colors)) {
      // As it was written, where nothing has changed. By night, what differs from the day has to be said.
      const before = Object.hasOwn(stated, name)
        ? readOklch(stated[name] ?? "")
        : mode === "light"
          ? start?.[name]
          : readOklch(made.light[name] ?? "");
      if (!from || !before || !same(before, value)) values[name] = written(value);
    }

    const moves = made.moved[mode];
    const move = (name: keyof ThemeMoves, wished: Wished | undefined, got: Oklch) => {
      const by = wished ? round(difference(wished.asked, got), 3) : 0;
      if (by > 0) moves[name] = by;
    };
    move("primary", primary, colors.primary);
    if (isHere) move("background", page, colors.background);
    if (!from) move("accent", accent, colors["glow-2"]);
  }
  if (radius !== undefined && radius >= 0 && radius < 100) made.light.radius = `${radius}rem`;
  return made;
}
