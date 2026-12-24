/** Eight themes to put on, with what a tile of each is painted in. For server files. */
import { themeStarts } from "../../generated/theme-starts";
import { hexToOklch, oklchCss } from "../../theme/color";
import { type Mode, makeTheme } from "../../theme/make-theme";
import { defaultSettings } from "../../theme/settings";
import { starters } from "../../theme/starters";
import { readTheme, tokensOf } from "../theme-tokens";
import { brandAt } from "./lamp-color";

/** The variables that a tile shows. */
const SHOWN = [
  "background",
  "foreground",
  "border",
  "primary",
  "primary-foreground",
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
] as const;
export type TileColors = Readonly<Record<string, string>>;

export interface ThemeTile {
  title: string;
  /** What the theme maker calls it: the theme it starts from, its colour and its corner. */
  from: string;
  brand: string;
  radius: number;
  colors: Readonly<Record<Mode, TileColors>>;
}

export const TILES = 8;

/** Round the colour wheel, with the greys last. */
const place = (brand: string) => {
  const [, chroma, hue] = hexToOklch(brand);
  return chroma < 0.02 ? 360 : hue;
};
export const roundTheWheel = <T extends { brand: string }>(all: readonly T[]): T[] =>
  [...all].sort((a, b) => place(a.brand) - place(b.brand));

/** So many of a list, evenly spread from its first to its last. */
export const spread = <T>(all: readonly T[], count: number): T[] =>
  all.length <= count
    ? [...all]
    : Array.from(
        { length: count },
        (_, at) => all[Math.round((at * (all.length - 1)) / (count - 1))] as T,
      );

/** A finished theme, in its own values. */
function finished({ id, title, brand, radius }: (typeof themeStarts)[number]): ThemeTile {
  const { light, dark } = tokensOf(readTheme(id));
  const shown = (values: Readonly<Record<string, string>>) =>
    Object.fromEntries(
      SHOWN.flatMap((name) =>
        values[`--${name}`] ? [[`--${name}`, values[`--${name}`] as string]] : [],
      ),
    );
  return {
    title,
    from: id,
    brand,
    radius,
    colors: { light: shown(light), dark: shown({ ...light, ...dark }) },
  };
}

/** Our own theme in another colour. */
function made({ name, hex }: (typeof starters)[number]): ThemeTile {
  const theme = makeTheme(hex);
  const shown = (mode: Mode) =>
    Object.fromEntries(
      SHOWN.flatMap((variable) => {
        const color = theme[mode][variable];
        return color ? [[`--${variable}`, oklchCss(color)]] : [];
      }),
    );
  return {
    title: name,
    from: defaultSettings.from,
    brand: hex,
    radius: defaultSettings.radius,
    colors: { light: shown("light"), dark: shown("dark") },
  };
}

const others = themeStarts.filter(({ id }) => id !== defaultSettings.from);

/** Whether there are enough finished themes to choose from. */
export const hasFinished = others.length >= TILES;

/** Until then: colours to start from, each worked out into a whole theme. */
const colours = [
  ...starters.filter(({ hex }) => hex !== defaultSettings.brand),
  { name: "Teal", hex: brandAt(190) },
  { name: "Sky", hex: brandAt(240) },
];

export const themeTiles = (): readonly ThemeTile[] =>
  hasFinished
    ? spread(roundTheWheel(others), TILES).map(finished)
    : roundTheWheel(colours.map(({ name, hex }) => ({ name, hex, brand: hex }))).map(made);
