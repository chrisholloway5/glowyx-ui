/**
 * Every colour of a theme, for light and dark, from one brand colour: what `deriveTheme` of the library makes
 * of it, as numbers, with the words about it.
 *
 * With another theme to start from, only what carries the brand is made anew, on that theme's surfaces,
 * and its small print if the brand's tint would swallow it.
 */

import { deriveTheme } from "glowyx-ui";
import type { ThemeValues } from "../content/theme-css.ts";
import { ownTheme } from "../generated/theme-starts";
import type { VisitTheme } from "../site/theme/apply";
import { difference, exactOklch, type Oklch, oklchCss, readOklch } from "./color.ts";
import { defaultSettings, startOf, type ThemeSettings, toQuery } from "./settings.ts";
import { wornValues } from "./wear.ts";

export type Mode = "light" | "dark";

/** The colours that this site names. A theme may have more. */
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

/** The last one made. The page, its CSS and the words about it ask for the same one, many times a second. */
let last: { hex: string; start: ThemeValues | undefined; theme: Theme } | undefined;

/** The whole theme from a six-digit hex colour, on the surfaces of `start` if there is one. */
export function makeTheme(hex: string, start?: ThemeValues): Theme {
  if (last?.hex !== hex || last.start !== start) last = { hex, start, theme: made(hex, start) };
  return last.theme;
}

/** A mode's colours, in the order of the theme it starts from. */
function madeFrom(base: Palette, theme: ThemeValues, mode: Mode): Palette {
  const colors = paletteOf(theme, mode);
  return Object.fromEntries(
    Object.entries(base).map(([name, before]) => [name, colors[name] ?? before]),
  ) as Palette;
}

const isSame = (a: Oklch, b: Oklch) => a.every((v, i) => v === b[i]);

function brandUse(brand: Oklch, colors: Palette): BrandUse {
  const { primary, "glow-1": first, "glow-3": third } = colors;
  return {
    button: isSame(primary, brand) ? "exact" : colors.background[0] > 0.5 ? "deeper" : "lighter",
    glow: isSame(first, brand)
      ? "glow-1"
      : isSame(third, brand)
        ? "glow-3"
        : difference(first, brand) < 0.05
          ? "close"
          : "apart",
  };
}

function made(hex: string, start: ThemeValues | undefined): Theme {
  const brand = exactOklch(hex);
  const [, c, h] = brand;
  const derived = deriveTheme({ primary: hex, from: start });
  const [light, dark] = (["light", "dark"] as const).map((mode) =>
    madeFrom(start ? paletteOf(start, mode) : own[mode], derived, mode),
  ) as [Palette, Palette];
  const turnFromRed = Math.abs(((h - 27 + 540) % 360) - 180);
  return {
    light,
    dark,
    use: { light: brandUse(brand, light), dark: brandUse(brand, dark) },
    grey: c < 0.02,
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
