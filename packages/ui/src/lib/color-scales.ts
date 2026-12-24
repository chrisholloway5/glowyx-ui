/**
 * The families of the colour scales, greys first and then round the wheel. Each has twelve steps that
 * change with light and dark, once `glowyx-ui/colors.css` or the file of the family,
 * `glowyx-ui/colors/teal.css`, is imported: `bg-teal-3 text-teal-11` with Tailwind, and
 * `var(--glowyx-teal-3)` without.
 *
 * For a menu of colours, or to give each category one of its own. Tailwind only writes the classes it finds
 * spelled out, so with a name that comes from data use the variable: `var(--glowyx-${family}-3)`.
 */
export const colorFamilies = [
  "gray",
  "slate",
  "heather",
  "sage",
  "sand",
  "clay",
  "red",
  "vermilion",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "cobalt",
  "indigo",
  "violet",
  "purple",
  "magenta",
  "rose",
] as const;

/** The name of a colour scale: "teal". */
export type ColorFamily = (typeof colorFamilies)[number];
