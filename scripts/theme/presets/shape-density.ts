/** preset-density.css: heights and gaps in four densities. */
import { complete, type ShapeSheet, twice, usage, type Values } from "./shape-sheet.ts";

/** Whole pixels where the page's text has its usual 16px, so that no line is blurred. */
const rem = (pixels: number) => `${pixels / 16}rem`;

/** The least height of what can be pressed. No density goes below it. */
export const TARGET = 24;

interface Density {
  /** A small, a middle and a large button or field. */
  controls: readonly [sm: number, md: number, lg: number];
  /** A button with an icon only. */
  xs?: number;
  /** At the sides of a button, and between its icon and its text. */
  pads: readonly [sm: number, md: number, lg: number];
  gaps: readonly [sm: number, md: number, lg: number];
  /** At the sides of a field. */
  fields: readonly [sm: number, md: number, lg: number];
  /** At the sides of a toggle. */
  toggles: readonly [sm: number, md: number, lg: number];
  /** A cell of a table, at its sides, and above and below its text. */
  cell: readonly [x: number, y: number];
  /** Above and below the text of a row in a menu or list. */
  item: number;
  /** In a card and in a dialog, and between their parts. */
  card: readonly [pad: number, gap: number];
  /** Between the fields of a form, between the choices of a list, and between a field and its label. */
  form: readonly [group: number, stack: number, field: number];
  /** In an accordion's section, in a popover. */
  pops: readonly [accordion: number, popover: number];
  /** More that only this density changes. */
  more?: Values;
}

const compact: Density = {
  controls: [28, 32, 36],
  pads: [10, 14, 18],
  gaps: [4, 6, 6],
  fields: [8, 10, 12],
  toggles: [8, 12, 16],
  cell: [6, 6],
  item: 4,
  card: [16, 12],
  form: [16, 8, 4],
  pops: [10, 12],
  more: { "glowyx-alert-pad": rem(12) },
};

const cozy: Density = {
  controls: [28, 36, 40],
  pads: [12, 16, 20],
  gaps: [6, 8, 8],
  fields: [8, 10, 12],
  toggles: [10, 14, 18],
  cell: [8, 8],
  item: 5,
  card: [20, 16],
  form: [20, 10, 6],
  pops: [12, 14],
};

const touch: Density = {
  controls: [40, 48, 56],
  xs: 32,
  pads: [16, 24, 28],
  gaps: [6, 8, 10],
  fields: [12, 16, 20],
  toggles: [14, 20, 24],
  cell: [16, 14],
  item: 12,
  card: [24, 24],
  form: [32, 16, 8],
  pops: [18, 20],
  more: {
    "glowyx-icon-sm": rem(16),
    "glowyx-icon-md": rem(20),
    "glowyx-checkbox-size": rem(20),
    "glowyx-checkbox-mark": rem(18),
    "glowyx-radio-group-size": rem(20),
    "glowyx-radio-group-mark": rem(10),
    "glowyx-switch-width": rem(52),
    "glowyx-switch-height": rem(32),
    "glowyx-switch-thumb": rem(28),
  },
};

const sizes = ["sm", "md", "lg"] as const;
const each = (name: string, values: readonly number[]) =>
  Object.fromEntries(sizes.map((size, at) => [`${name}-${size}`, rem(values[at] ?? 0)]));

/** The most telling first: a page of the docs names the first four. */
const valuesOf = (density: Density): Values => ({
  "glowyx-control-md": rem(density.controls[1]),
  "glowyx-pad-cell": rem(density.cell[0]),
  "glowyx-pad-card": rem(density.card[0]),
  "glowyx-gap-group": rem(density.form[0]),
  ...(density.xs && { "glowyx-control-xs": rem(density.xs) }),
  ...each("glowyx-control", density.controls),
  ...each("glowyx-control-pad", density.pads),
  ...each("glowyx-control-gap", density.gaps),
  ...each("glowyx-pad-field", density.fields),
  ...each("glowyx-toggle-pad", density.toggles),
  "glowyx-pad-cell-y": rem(density.cell[1]),
  "glowyx-pad-item": rem(density.item),
  "glowyx-pad-dialog": rem(density.card[0]),
  "glowyx-card-gap": rem(density.card[1]),
  "glowyx-dialog-gap": rem(density.card[1]),
  "glowyx-gap-stack": rem(density.form[1]),
  "glowyx-field-gap": rem(density.form[2]),
  "glowyx-accordion-pad": rem(density.pops[0]),
  "glowyx-popover-pad": rem(density.pops[1]),
  ...density.more,
});

export const densities = { compact, cozy, touch } as const;

const classes = {
  "density-compact": valuesOf(compact),
  "density-cozy": valuesOf(cozy),
  "density-normal": {},
  "density-touch": valuesOf(touch),
};

/** What differs between the two, so that the rule for a finger is short. */
const lifted = (() => {
  const [from, to] = [classes["density-compact"], classes["density-cozy"]];
  const names = [...new Set([...Object.keys(from), ...Object.keys(to)])];
  const [before, after] = [complete(names, from), complete(names, to)];
  return Object.fromEntries(
    names.filter((name) => before[name] !== after[name]).map((name) => [name, after[name] ?? ""]),
  );
})();

const compactByFinger = `${twice("density-compact")}:not(:where(.density-force))`;

export const density: ShapeSheet = {
  id: "preset-density",
  about: `Heights and gaps in four densities, on the page or on a part of it: \`density-compact\`, \`density-cozy\`,
\`density-normal\`, which is the default and takes a part back to it, and \`density-touch\`. The text keeps
its size in all four.

Under a finger compact is as cozy, unless the class \`density-force\` stands beside it.

${usage("preset-density", "shape-density.ts")}`,
  classes,
  layered: `@media (pointer: coarse) {
:host(${compactByFinger}),
${compactByFinger} {
${Object.entries(lifted)
  .map(([name, value]) => `--${name}: ${value};`)
  .join("\n")}
}
}`,
};
