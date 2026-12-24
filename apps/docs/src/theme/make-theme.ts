/**
 * Every colour of a theme, for light and dark, from one brand colour.
 *
 * The numbers are our own theme's (packages/ui/src/styles/tokens.css, by way of generated/). Each hue
 * there counts as a turn from the brand's, so our cobalt gives our own theme back, and another colour
 * gives the theme that would have been made around it. A colour that tokens.css gains later follows
 * the same rule, without a line here.
 *
 * With another theme to start from, only what carries the brand is made anew, on that theme's surfaces,
 * and its small print if the brand's tint would swallow it.
 */

import type { ThemeValues } from "../content/theme-css.ts";
import { ownTheme } from "../generated/theme-starts";
import type { VisitTheme } from "../site/theme/apply";
import {
  contrast,
  difference,
  exactOklch,
  fitToSrgb,
  mixOklab,
  type Oklch,
  oklchCss,
  oklchToRgb,
  over,
  type Rgb,
  readOklch,
} from "./color.ts";
import { shares } from "./pairs.ts";
import { defaultSettings, startOf, type ThemeSettings, toQuery } from "./settings.ts";
import { wornValues } from "./wear.ts";

export type Mode = "light" | "dark";

/** Text needs 4.5:1 and edges and marks 3:1. The hair above covers rounding in other tools. */
const TEXT = 4.55;
const EDGE = 3.03;
/** The least two chart colours may differ, in OKLab, unless the theme we start from has them closer. */
const APART = 0.12;
const WHITE: Oklch = [1, 0, 0];
const BLACK: Oklch = [0, 0, 0];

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
  | "ring"
  | "glow-1"
  | "glow-2"
  | "glow-3"
  | "chart-1"
  | "chart-2"
  | "chart-3"
  | "chart-4"
  | "chart-5";
export type Palette = Record<CoreName, Oklch> & Record<string, Oklch>;

/** What became of the chosen colour in one mode. */
export interface BrandUse {
  button: "exact" | "deeper" | "lighter";
  /** Which glow is the chosen colour itself, or how far the first one is from it. */
  glow: "glow-1" | "glow-3" | "close" | "apart";
}

export interface Theme {
  light: Palette;
  dark: Palette;
  use: Record<Mode, BrandUse>;
  /** The chosen colour is a grey, so the glows are greys and the charts keep the default hues. */
  grey: boolean;
  /** The chosen colour looks like `destructive`: a delete button needs more than its colour. */
  nearDestructive: boolean;
}

/** Status colours mean the same in every theme, so they don't follow the brand. */
const STATUS = /^(?:destructive|success|warning|info)(?:-|$)/;
/** Shades of the main colour, such as a pressed button's: as far from it as in the theme it starts from. */
const SHADE = /^primary-(?!foreground$)/;
/** The colour of a chart's series. */
const SERIES = /^chart-(\d+)$/;
/** The text on a colour of a chart: on `chart-3` stands `chart-on-3`, on `chart-scale-3` `chart-scale-on-3`. */
const CHART_TEXT = /^(chart(?:-scale|-diverging)?)-on-(\d+)$/;

/** The colours of one mode, as numbers. What isn't a plain colour, such as a shadow, is left out. */
export function paletteOf({ light, dark }: ThemeValues, mode: Mode): Palette {
  const values = mode === "dark" ? { ...light, ...dark } : light;
  return Object.fromEntries(
    Object.entries(values).flatMap(([name, value]) => {
      const color = readOklch(value);
      return color ? [[name, color]] : [];
    }),
  ) as Palette;
}

const own: Record<Mode, Palette> = {
  light: paletteOf(ownTheme, "light"),
  dark: paletteOf(ownTheme, "dark"),
};
/** The hue our own theme is built around. */
const OWN_HUE = own.light.primary[2];

/**
 * The most of each glow that lies under text, over the background: Beams, and in light mode a speck
 * of Particles in its own pool of light. Waves is stronger on paper, but its blur keeps it below.
 * Measured on pictures of the effects, which show a little more than their own numbers say:
 * e2e/theme-glows.spec.ts holds these to it.
 */
export const glowUnderText: Record<Mode, readonly [number, number, number]> = {
  light: [0.27, 0.3, 0.38],
  dark: [0.35, 0.26, 0.05],
};
/** The most of a glow that Tilt Card and Spotlight Card let through, over a card. */
export const GLOW_ON_CARD = 0.2;
/** The least text colour the text effects mix into a glow they write with: lib/glow.ts's deepen(). */
export const glowInText = [0.9, 0.7] as const;

/** Yellows turn olive as they darken. Turning them towards orange keeps them gold, as chart-3 does in our own theme. */
function deepenedHue(hue: number, by: number): number {
  const yellow = Math.max(0, Math.min(1, (hue - 60) / 20, (145 - hue) / 20));
  return hue - 60 * by * yellow;
}

/** The colour itself if it passes, or else the nearest lightness of it that does, in steps of 0.005. */
function settle(start: Oklch, step: number, passes: (color: Oklch) => boolean): Oklch {
  if (passes(start)) return start;
  for (let l = start[0] + step; ; l += step) {
    const hue = step < 0 ? deepenedHue(start[2], start[0] - l) : start[2];
    const color = fitToSrgb([l, start[1], hue]);
    if (passes(color) || l <= 0 || l >= 1) return color;
  }
}

/** Our own theme with each hue turned round to the brand's. */
function turned(mode: Mode, hue: number, color: number): Palette {
  /** Companions come from across the wheel, going the way round that stays clear of green. */
  const way = hue >= 145 && hue < 325 ? 1 : -1;
  return Object.fromEntries(
    Object.entries(own[mode]).map(([name, value]) => {
      const [l, c, h] = value;
      if (STATUS.test(name)) return [name, value];
      const turn = ((h - OWN_HUE + 540) % 360) - 180;
      // Surfaces, text and lines have the brand's own hue at a whisper.
      if (c < 0.05 && Math.abs(turn) <= 10) return [name, fitToSrgb([l, c * color, hue])];
      // A chart needs its hues even in a grey theme.
      const strength = name.startsWith("chart-") ? 1 : color;
      return [name, fitToSrgb([l, c * strength, (hue + way * turn + 360) % 360])];
    }),
  ) as Palette;
}

function palette(
  mode: Mode,
  brand: Oklch,
  hue: number,
  start: Palette | undefined,
): { colors: Palette; use: BrandUse } {
  const [L, C] = brand;
  /** 0 for a grey, 1 for any real colour: how much tint the neutrals and companions take. */
  const color = Math.min(1, C / 0.08);
  const ours = turned(mode, hue, color);
  const out: Palette = start
    ? { ...start, "primary-foreground": ours["primary-foreground"] }
    : { ...ours };
  /** Whether the page is light. A theme may be dark in both modes. */
  const light = out.background[0] > 0.5;
  if (start && light !== (mode === "light"))
    out["primary-foreground"] = turned(light ? "light" : "dark", hue, color)["primary-foreground"];

  const rgb = (name: CoreName): Rgb => oklchToRgb(out[name]);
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
    const fill = oklchToRgb(candidate);
    const fills = [fill, ...surfaces.map((s) => over(fill, shares.hovered, s))];
    return meets(TEXT, words, [...fills, ...fills.map(press)]) && meets(EDGE, fill, surfaces);
  };
  /** The candidate, and what a share of it leaves of a surface. */
  const tinted =
    (share: number, surface: Rgb, ratio: (fill: Rgb, ground: Rgb) => number): Measure =>
    (candidate) => {
      const fill = oklchToRgb(candidate);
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
          contrast(oklchToRgb(candidate), s),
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

  let button: BrandUse["button"] = "exact";
  if (isButton(brand)) {
    out.primary = brand;
  } else {
    button = light ? "deeper" : "lighter";
    // A grey goes further than a colour does, so its buttons don't look disabled.
    const from = light ? L : Math.max(L, 0.7 * color + 0.93 * (1 - color));
    const first = settle(fitToSrgb([from, C, hue]), light ? -0.005 : 0.005, isButton);
    const grey = fitToSrgb([first[0] * color + 0.25 * (1 - color), first[1], first[2]]);
    out.primary = light && color < 1 && isButton(grey) ? grey : first;
  }
  const primary = out.primary;
  if (start) {
    // A darker brand tints a selected row more than the theme's own did. Its small print follows, by as
    // little as will do: no colour of a button could make up for it.
    const row = (color: Oklch, s: Rgb) => over(oklchToRgb(color), shares.selectedRow, s);
    const rows = surfaces.map((s) => {
      const had = contrast(small, row(start.primary, s));
      return { ground: row(primary, s), need: Math.min(TEXT, had) };
    });
    out["muted-foreground"] = settle(out["muted-foreground"], light ? -0.005 : 0.005, (candidate) =>
      rows.every(({ ground, need }) => contrast(oklchToRgb(candidate), ground) >= need),
    );
    small = rgb("muted-foreground");
  }
  out["chart-1"] = primary;
  out.ring = light ? fitToSrgb([primary[0] + 0.05, primary[1], primary[2]]) : primary;
  const before = start ?? own[mode];
  for (const [name, [l, c]] of Object.entries(before)) {
    if (!SHADE.test(name)) continue;
    const chroma = before.primary[1] > 0.02 ? c / before.primary[1] : 1;
    out[name] = fitToSrgb([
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
        tinted(glowUnderText[mode][index], background, (_, ground) => contrast(small, ground)),
        tinted(GLOW_ON_CARD, card, (_, ground) => contrast(small, ground)),
      ],
      start?.[(["glow-1", "glow-2", "glow-3"] as const)[index]],
    );
  const asText = (index: 0 | 1): Rule =>
    wanted(
      TEXT,
      [...surfaces, muted].map(
        (s) => (candidate) => contrast(mixOklab(candidate, glowInText[index], out.foreground), s),
      ),
      start?.[(["glow-1", "glow-2"] as const)[index]],
    );

  /** A glow that does both jobs. A few saturated reds and pinks can't at any lightness, and give up chroma. */
  const written = (from: Oklch, index: 0 | 1): Oklch => {
    const under = underText(index);
    const read = asText(index);
    for (let next = from; ; ) {
      const quiet = settle(next, light ? 0.005 : -0.005, under);
      const glow = settle(quiet, light ? -0.005 : 0.005, read);
      if (under(glow) || glow[1] < 0.01) return glow;
      next = fitToSrgb([from[0], next[1] * 0.9, from[2]]);
    }
  };

  // glow-1 is the chosen colour, lifted to glow if it is too dark to.
  const glows = light ? (button === "exact" ? 0.58 : L) : 0.7;
  const first = written(L >= glows ? brand : fitToSrgb([glows, C, hue]), 0);
  out["glow-1"] = first;
  if (!start) {
    out["glow-2"] = written(out["glow-2"], 1);
    // A colour too pale to write with goes where our own theme keeps its yellow: the third glow.
    const third = underText(2);
    const pale = L >= glows && first !== brand && third(brand);
    out["glow-3"] = settle(pale ? brand : out["glow-3"], light ? 0.005 : -0.005, third);
  }
  const glow =
    first === brand
      ? "glow-1"
      : out["glow-3"] === brand
        ? "glow-3"
        : difference(first, brand) < 0.05
          ? "close"
          : "apart";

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
    const drawn: Rule = (candidate) => meets(EDGE, oklchToRgb(candidate), grounds);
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
    const [white, black] = [WHITE, BLACK].map((ink) =>
      contrast(oklchToRgb(ink), oklchToRgb(ground)),
    ) as [number, number];
    out[name] = white >= black ? WHITE : BLACK;
  }
  return { colors: out, use: { button, glow } };
}

/** The last one made. The page, its CSS and the words about it ask for the same one, many times a second. */
let last: { hex: string; start: ThemeValues | undefined; theme: Theme } | undefined;

/** The whole theme from a six-digit hex colour, on the surfaces of `start` if there is one. */
export function makeTheme(hex: string, start?: ThemeValues): Theme {
  if (last?.hex !== hex || last.start !== start) last = { hex, start, theme: made(hex, start) };
  return last.theme;
}

function made(hex: string, start: ThemeValues | undefined): Theme {
  const brand = exactOklch(hex);
  const [, c, h] = brand;
  const grey = c < 0.02;
  const hue = grey ? OWN_HUE : h;
  const light = palette("light", brand, hue, start && paletteOf(start, "light"));
  const dark = palette("dark", brand, hue, start && paletteOf(start, "dark"));
  const turnFromRed = Math.abs(((h - 27 + 540) % 360) - 180);
  return {
    light: light.colors,
    dark: dark.colors,
    use: { light: light.use, dark: dark.use },
    grey,
    nearDestructive: c > 0.12 && turnFromRed < 15,
  };
}

/** The numbers of our own text colour, as shadows and veils have them written out. */
const inkOf = (color: Oklch) => color.join(" ");

/** Everything that the settings give a variable, in the order of the theme they start from. */
export function valuesOf(settings: ThemeSettings, start?: ThemeValues): ThemeValues {
  const base = start ?? ownTheme;
  const unchanged = startOf(settings.from) ?? defaultSettings;
  const { light, dark } = base;
  const values: ThemeValues = { light: { ...light }, dark: { ...dark } };
  if (settings.brand !== unchanged.brand) {
    const theme = makeTheme(settings.brand, start);
    for (const mode of ["light", "dark"] as const) {
      for (const [name, value] of Object.entries(base[mode])) {
        const color = theme[mode][name];
        values[mode][name] =
          color && readOklch(value)
            ? oklchCss(color)
            : value.replace(
                `oklch(${inkOf(own.light.foreground)}`,
                `oklch(${inkOf(theme.light.foreground)}`,
              );
      }
    }
  }
  if (settings.radius !== unchanged.radius) values.light.radius = `${settings.radius}rem`;
  return values;
}

/** What a theme to start from is made of, for this site and for the arithmetic. */
export interface LoadedStart {
  theme: VisitTheme;
  values: ThemeValues;
}

const onlyChanged = (
  now: Readonly<Record<string, string>>,
  before: Readonly<Record<string, string>>,
) => Object.fromEntries(Object.entries(now).filter(([name, value]) => before[name] !== value));

/**
 * The theme that these settings make, to put on a page. The font isn't in it: a page wears fonts
 * beside a theme (site/theme/apply.ts). `start` is needed for every theme to start from but our own.
 */
export function themeOf(settings: ThemeSettings, start?: LoadedStart): VisitTheme {
  const query = toQuery({ ...settings, font: defaultSettings.font });
  const from = startOf(settings.from);
  if (query === "") return { id: "theme", title: "Glowyx theme", css: "" };
  if (!start) {
    const css = wornValues(valuesOf({ ...settings, from: defaultSettings.from }));
    return { id: `custom:${query.slice(1)}`, title: "Your theme", css };
  }
  if (from && settings.brand === from.brand && settings.radius === from.radius) return start.theme;
  const made = valuesOf(settings, start.values);
  const changes = wornValues({
    light: onlyChanged(made.light, start.values.light),
    dark: onlyChanged(made.dark, start.values.dark),
  });
  return {
    id: `custom:${query.slice(1)}`,
    title: `Your ${start.theme.title}`,
    css: start.theme.css + changes,
  };
}
