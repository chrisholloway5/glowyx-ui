/** preset-radius.css: seven corner styles, from square to pill. */
import { type ShapeSheet, usage, type Values } from "./shape-sheet.ts";

/**
 * How round a card, a dialog or a text box of several lines gets at most. With more its text would stand
 * in the corner, and a high box would look like a pill.
 */
const MOST = "1.5rem";
const most = (corner: string) => `min(${corner}, ${MOST})`;

/** The corner of a field, as it follows from the corner of the page by itself. */
const FIELD = "calc(var(--radius) * 0.875)";

/**
 * Buttons and badges by themselves are pills from a corner of 6px on, and a pill beside a card with a
 * corner of 2px looks as if it came from another page.
 */
const asFields: Values = {
  "glowyx-radius-control": FIELD,
  "glowyx-radius-chip": FIELD,
};

/** Every corner that goes by the page's, but for these. */
const wide: Values = {
  "glowyx-radius-card": most("var(--radius) * 1.25"),
  "glowyx-radius-media": most("var(--radius) * 1.25"),
  "glowyx-drawer-radius": most("var(--radius) * 1.25"),
};

/**
 * A radio is round and a checkbox is not, by that people tell them apart, and a switch without its round
 * ends looks like a field.
 */
const ROUND = "calc(infinity * 1px)";

export const corners = {
  square: { radius: "0rem", "glowyx-switch-radius": ROUND },
  sharp: { radius: "0.125rem", ...asFields, "glowyx-switch-radius": ROUND },
  small: { radius: "0.375rem", ...asFields },
  medium: { radius: "0.625rem" },
  round: { radius: "1rem" },
  large: { radius: "1.5rem", "glowyx-radius-field": "calc(var(--radius) * 0.75)", ...wide },
  pill: {
    radius: "1.5rem",
    // Half of the highest field, which is 56px. More would make a pill of a box that holds many values.
    "glowyx-radius-field": "min(var(--radius) * 4, 1.75rem)",
    "glowyx-textarea-radius": most("var(--radius) * 0.875"),
    ...wide,
  },
} as const satisfies Record<string, Values>;

export const radius: ShapeSheet = {
  id: "preset-radius",
  about: `Seven corner styles, on the page or on a part of it: \`corners-square\`, \`corners-sharp\`, \`corners-small\`,
\`corners-medium\`, \`corners-round\`, which is the default and takes a part back to it, \`corners-large\` and
\`corners-pill\`. Each sets --radius, which every corner is worked out from, and the corners that one number
doesn't get right.

${usage("preset-radius", "shape-radius.ts")}`,
  classes: Object.fromEntries(
    Object.entries(corners).map(([name, values]) => [`corners-${name}`, values]),
  ),
  endsAtThemes: true,
};
