/** preset-text.css: four text sizes for a page or a part of it, on top of what the browser is set to. */
import { inside, lines, type ShapeSheet, usage, type Values } from "./shape-sheet.ts";

export const scales = { small: 0.9375, normal: 1, large: 1.125, largest: 1.25 } as const;

/** The reader's factor and the theme's own, where a text stands. */
export const FACTORS = "var(--glowyx-type-scale, 1) * var(--glowyx-type-base, 1)";

/** Nothing over 12px goes under it, and what is smaller stays as it is. */
export const scaled = (rem: number) =>
  `max(${Math.min(rem, 0.75)}rem, calc(${rem}rem * ${FACTORS}))`;

/** Sizes between two of Tailwind's steps, which stand in our components as they are. */
export const between = [0.625, 0.6875, 0.8125, 0.9375];

const controls: Values = {
  "glowyx-control-text-sm": scaled(0.8125),
  "glowyx-control-text-md": scaled(0.875),
};
const of = (scale: number): Values => ({ "glowyx-type-scale": String(scale), ...controls });

/** A text that has another size from some width on keeps both. */
const steady = `:not(${["sm", "md", "lg", "xl"].map((width) => `[class*="${width}:text-"]`).join(", ")})`;
const anywhere = inside(...Object.keys(scales).map((name) => `letters-${name}`));
/** The class itself, not the same behind a `sm:` or a `hover:`, in a part that has a text size. */
const has = (word: string) => `:is([class^="${word}"], [class*=" ${word}"])${steady}${anywhere}`;

export const text: ShapeSheet = {
  id: "preset-text",
  about: `Four text sizes for the page or for a part of it: \`letters-small\`, \`letters-normal\`, which is the default
and takes a part back to it, \`letters-large\` and \`letters-largest\`. They multiply what the browser and
the theme are set to, and never replace it.

${usage("preset-text", "shape-text.ts")}`,
  classes: {
    "letters-small": of(scales.small),
    "letters-normal": {},
    "letters-large": of(scales.large),
    "letters-largest": of(scales.largest),
  },
  layered: `/* A theme inside has a factor of its own, so they are worked out anew. */
:where(.letters-small, .letters-large, .letters-largest) :where([class*="theme-"]) {
${lines(controls)}
}`,
  rules: `/* theme.css and styles.css let Tailwind's own steps follow, and these are the sizes between them. */
${between.map((rem) => `${has(`text-[${rem}rem]`)} {\nfont-size: ${scaled(rem)};\n}`).join("\n\n")}

${has("text-[0.8125rem]/5")} {
line-height: calc(1.25rem * ${FACTORS});
}`,
};
