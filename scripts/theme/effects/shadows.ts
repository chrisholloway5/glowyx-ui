/** effect-shadows.css: eight characters of shadow in six heights, and the steps and roles of the theme. */
import { loadGroups } from "../tokens.ts";
import { boxShadow, inRtl, type Sheet, type Styles, WIREFRAME } from "./sheet.ts";

/** How far each height stands off the page, in pixels. */
const heights = [1, 2, 6, 12, 24, 40];
const hardHeights = [2, 3, 4, 6, 8, 12];

const STRENGTH = "var(--glowyx-shadow-strength, 1)";
/** A shadow hardly shows on a dark page, so there it is twice as strong. */
const BY_MODE = `${STRENGTH} * (1 + var(--glow-dark, 0))`;

const faded = (colour: string, percent: number, strength = BY_MODE) =>
  `color-mix(in oklab, ${colour} calc(${percent}% * ${strength}), transparent)`;
const shade = (percent: number) => faded("var(--shadow-color, #000)", percent);

/** The main colour, by night nearly black: a light shadow on a dark page would be a glow. */
const TINT =
  "color-mix(in oklab, var(--primary), var(--shadow-color, #000) calc(88% * var(--glow-dark, 0)))";
const HARD = "var(--glowyx-shadow-hard, var(--foreground))";

const px = (value: number) => (value === 0 ? "0" : `${Math.round(value * 100) / 100}px`);
/** Pixels to the end of the line: to the left where the text runs from right to left. */
const aside = (value: number) => `calc(${px(value)} * var(--glowyx-shadow-side))`;

const layer = (x: string, y: number, blur: number, spread: number, colour: string) =>
  [x, px(y), px(blur), px(spread), colour].join(" ");

type Character = (y: number, step: number) => string[];

/** The characters, each a recipe that takes the height. */
const characters: Readonly<Record<string, Character>> = {
  soft: (y) => [
    layer("0", y, 3 * y, -y / 4, shade(10)),
    layer("0", Math.max(1, y / 3), Math.max(2, y), 0, shade(6)),
  ],
  crisp: (y) => [layer("0", y, 1.5 * y, 0, shade(14)), layer("0", 0, 0, 1, shade(6))],
  quiet: (y) => [layer("0", y, 2 * y, 0, shade(8))],
  deep: (y) => [
    layer("0", y / 4, y / 2, 0, shade(8)),
    layer("0", y / 2, 1.5 * y, -y / 8, shade(12)),
    layer("0", y, 4 * y, -y / 4, shade(28)),
  ],
  tinted: (y) => [
    layer("0", y, 3 * y, -y / 4, faded(TINT, 30)),
    layer("0", Math.max(1, y / 3), Math.max(2, y), 0, faded(TINT, 12)),
  ],
  long: (y) => [layer(aside(y), y, 2.5 * y, -y / 3, shade(22))],
  hard: (_, step) => {
    const far = hardHeights[step] ?? 0;
    return [layer(aside(far), far, 0, 0, faded(HARD, 100, STRENGTH))];
  },
  lifted: (y) => [layer("0", y, 2 * y, -y / 2, shade(30))],
};

const withShadow = (value: string): Styles => ({ "--tw-shadow": value, "box-shadow": boxShadow });

/** One that falls to the side does so with the reading direction, as the light on the page is turned. */
function body(value: string): Styles {
  if (!value.includes("--glowyx-shadow-side")) return withShadow(value);
  return {
    "--glowyx-shadow-side": "1",
    ...withShadow(value),
    ...inRtl({ "--glowyx-shadow-side": "-1" }),
  };
}

export const shadowNames = Object.keys(characters).flatMap((name) =>
  heights.map((_, step) => `shadow-${name}-${step + 1}`),
);

/** The shadow variables of the theme as classes: `shadow-step-lg`, `shadow-role-card`. */
function named(): Record<string, Styles> {
  const roles = ["control", "card", "popup", "dialog", "floating", "drag"];
  const tokens = loadGroups().flatMap((group) => group.tokens);
  return Object.fromEntries(
    tokens.flatMap(({ name, type, derives }) => {
      const [, inset, which = ""] = /^glowyx-shadow-(inset-)?(\w+)$/.exec(name) ?? [];
      if (type !== "shadow" || !which || !derives) return [];
      const value = `var(--${name}, ${derives})`;
      if (inset) {
        const styles = { "--tw-inset-shadow": value, "box-shadow": boxShadow };
        return [[`shadow-inset-${which}`, styles]];
      }
      return [[`shadow-${roles.includes(which) ? "role" : "step"}-${which}`, withShadow(value)]];
    }),
  );
}

export const shadows = (): Sheet => ({
  id: "effect-shadows",
  about: `Forty-eight shadows, \`shadow-<character>-<1 to 6>\`: soft, crisp, quiet, deep, tinted, long, hard, lifted.
And the theme's own: \`shadow-step-<xs to 2xl>\`, \`shadow-inset-<sm to lg>\`, and by what they are for,
\`shadow-role-<control, card, popup, dialog, floating, drag>\`.

In the package it is glowyx-ui/themes/effect-shadows.css, for after theme.css, and without Tailwind
glowyx-ui/themes/plain/effect-shadows.css.

--shadow-color colours them all, --glowyx-shadow-strength makes them stronger, or 0 takes them away.
Written by scripts/theme/effects/write.ts from shadows.ts. Don't edit it.`,
  // Nothing has a shadow in the wireframe mode, one in the main colour neither.
  rules: { [`:host(${WIREFRAME}),\n${WIREFRAME}`]: { "--glowyx-shadow-strength": "0" } },
  classes: {
    ...Object.fromEntries(
      Object.entries(characters).flatMap(([name, make]) =>
        heights.map((y, step) => [`shadow-${name}-${step + 1}`, body(make(y, step).join(", "))]),
      ),
    ),
    ...named(),
  },
});
