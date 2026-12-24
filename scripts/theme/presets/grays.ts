/**
 * themes/preset-gray.css: the twelve quiet colours of a theme in six casts, the grey families of
 * ../color-scales.ts. Each has the lightness of the default theme's colour, so its contrast stays, with a
 * hue of its own and more or less chroma.
 */
import { oklch, parse } from "culori";
import { defaultValues, loadGroups, type Mode } from "../tokens.ts";
import { themed } from "../write-css.ts";
import { onAny, onElement, rule, sheet } from "./colour-css.ts";

export interface Gray {
  hue: number;
  /** How much of the default theme's chroma it has. */
  chroma: number;
}

export const grays: Readonly<Record<string, Gray>> = {
  gray: { hue: 0, chroma: 0 },
  slate: { hue: 250, chroma: 1.5 },
  heather: { hue: 305, chroma: 1.2 },
  sage: { hue: 155, chroma: 1.2 },
  sand: { hue: 85, chroma: 1.2 },
  clay: { hue: 45, chroma: 1.2 },
};

/** The colour itself, or by its name the one that it always equals. */
const quiet = {
  background: null,
  foreground: null,
  card: null,
  "card-foreground": "foreground",
  popover: null,
  "popover-foreground": "foreground",
  secondary: null,
  "secondary-foreground": "foreground",
  muted: null,
  "muted-foreground": null,
  border: null,
  input: null,
} as const;
export type Quiet = keyof typeof quiet;
export const quietTokens = Object.keys(quiet) as Quiet[];

const defaults = defaultValues(loadGroups());

/** At night the default theme's muted words are a little dim for a colour without a hue. */
const lightnessOf = (token: Quiet, mode: Mode, own: number) =>
  token === "muted-foreground" && mode === "dark" ? 0.76 : own;

const rounded = (value: number) => String(Number(value.toFixed(4)));

function grayOf({ hue, chroma }: Gray, token: Quiet, mode: Mode): string {
  const own = oklch(parse(defaults[mode][token] ?? ""));
  if (!own) throw new Error(`The default theme has no --${token} in ${mode} mode`);
  const c = own.c * chroma;
  return `oklch(${rounded(lightnessOf(token, mode, own.l))} ${rounded(c)} ${c === 0 ? 0 : hue})`;
}

/** All twelve in one mode. */
export const grayValues = (gray: Gray, mode: Mode) =>
  Object.fromEntries(quietTokens.map((token) => [token, grayOf(gray, token, mode)])) as Record<
    Quiet,
    string
  >;

const about = `
Greys: \`grays-<name>\` on html, or on any part of a page, gives the page, its cards, lines and words another
cast, by day and by night. It goes over any theme, which keeps its main colour, its corners and its
shadows, and together with a brand: \`grays-sand brand-emerald\`.

Written by \`node scripts/theme/presets/colour-files.ts\` from the table in grays.ts. Don't edit it.
`;

export function grayCss(): string {
  const all = Object.entries(grays).map(([name, gray]) => ({
    name: `grays-${name}`,
    light: grayValues(gray, "light"),
    dark: grayValues(gray, "dark"),
  }));
  /** What is the same in all of them, or reads another, needs to be said once. */
  const shared = quietTokens.flatMap((token) =>
    (["light", "dark"] as const).flatMap((mode) => {
      const other = quiet[token];
      if (other) return [{ token, mode, value: `var(--glowyx-${mode}-${other})` }];
      const values = new Set(all.map((gray) => gray[mode][token]));
      const [value = ""] = values;
      return values.size === 1 ? [{ token, mode, value }] : [];
    }),
  );
  const isShared = (token: Quiet, mode: Mode) =>
    shared.some((each) => each.token === token && each.mode === mode);
  const line = (mode: Mode, token: Quiet, value: string) => `--glowyx-${mode}-${token}: ${value};`;
  return sheet(about, [
    ...all.map((gray) =>
      rule(
        onElement(gray.name, 2),
        quietTokens.flatMap((token) =>
          (["light", "dark"] as const).flatMap((mode) =>
            isShared(token, mode) ? [] : [line(mode, token, gray[mode][token])],
          ),
        ),
      ),
    ),
    rule(
      onAny(
        "grays-",
        all.map(({ name }) => name),
      ),
      [
        ...shared.map(({ token, mode, value }) => line(mode, token, value)),
        ...quietTokens.map((token) => `--${token}: ${themed(token)};`),
      ],
    ),
  ]);
}
