/** preset-field.css: four looks for everything people type and pick in. */
import { type ShapeSheet, usage, type Values } from "./shape-sheet.ts";

/**
 * So much of the text's colour. Each field mixes it where it stands, from its own text over the surface
 * below it: so it is right on a page and on a muted card, by day and by night, and in a dark part of a
 * light page.
 */
const ink = (percent: number) => `color-mix(in oklab, currentColor ${percent}%, transparent)`;

/** The least that WCAG 1.4.11 asks of what marks a field is 3:1. This has more, on the fill below too. */
export const LINE = 60;
export const FILL = 7;

const NONE = "transparent";
const line = ink(LINE);
const flat: Values = { "glowyx-fields-shadow": "0 0 #0000" };

export const field: ShapeSheet = {
  id: "preset-field",
  about: `Four looks for everything people type and pick in, on the page or on a part of it: \`fields-outline\`, which
is the default and takes a part back to it, \`fields-filled\`, \`fields-underline\` and \`fields-plain\`. A field
with a \`variant\` of its own keeps that, and an error has its full red edge in all four.

${usage("preset-field", "shape-field.ts")}`,
  classes: {
    "fields-outline": {},
    "fields-filled": {
      "glowyx-fields-fill": ink(FILL),
      "glowyx-fields-line": NONE,
      "glowyx-fields-line-below": line,
      "glowyx-fields-line-hover": NONE,
      ...flat,
    },
    "fields-underline": {
      "glowyx-fields-line": NONE,
      "glowyx-fields-line-below": line,
      "glowyx-fields-pad": "0px",
      "glowyx-fields-corner": "0px",
      "glowyx-fields-fill": NONE,
      "glowyx-fields-line-hover": NONE,
      "glowyx-fields-line-area": line,
      ...flat,
    },
    "fields-plain": {
      "glowyx-fields-line": NONE,
      "glowyx-fields-line-hover": line,
      "glowyx-fields-line-below": line,
      "glowyx-fields-fill": NONE,
      ...flat,
    },
  },
};
