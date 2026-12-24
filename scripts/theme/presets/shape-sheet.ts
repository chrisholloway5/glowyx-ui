/**
 * The files of the settings of shape and feel, `themes/preset-<name>.css`: density, corners, fields,
 * focus, motion, depth and text size. `node scripts/theme/presets/shape-write.ts` writes them, each from
 * a table beside this file.
 *
 * They are plain CSS and not `@utility`: an app puts such a class together while it runs, as in
 * `density-${density}`, where Tailwind doesn't see it. So one file does for apps with and without it.
 *
 * Each class says every variable of its file, also those that it leaves as they are: a part takes the
 * default back from the part around it that way. `initial` is a variable without a value, and whoever
 * reads it takes what stands behind its own comma.
 */
import { whole } from "./colour-css.ts";

/** Variables by their names without the dashes, and what each is. */
export type Values = Readonly<Record<string, string>>;

export interface ShapeSheet {
  /** The name of its file, and of its entry. */
  id: string;
  /** The first comment of its file. */
  about: string;
  /** What each class sets, by its name. The class of the default sets nothing. */
  classes: Readonly<Record<string, Values>>;
  /** A theme gives these variables itself, so what a class outside it says of them ends at the theme. */
  endsAtThemes?: boolean;
  /** Rules in the same layer, after the classes. */
  layered?: string;
  /**
   * Rules in no layer, which win over a component's own classes. Each stands `inside` a class of the file: a
   * page that imports the file and has none of its classes has to stay as it was.
   */
  rules?: string;
}

/**
 * A class counts twice in its own selector. So it wins over a theme on the same element, whichever file
 * comes first: the reader who chose square corners gets them in every theme.
 */
export const twice = (name: string) => `.${name}.${name}`;

/** On an element of a page, and on the element that holds a shadow root. */
export const on = (name: string) => `:host(${twice(name)}),\n${twice(name)}`;

/** Any of these classes, without their dots. */
const any = (names: readonly string[]) => {
  const all = names.map((name) => `.${name}`).join(", ");
  return names.length === 1 ? all : `:is(${all})`;
};

/**
 * What has one of these classes, and all that is in it, in a shadow root too. It stands at the end of a
 * selector and gives it no weight. A part inside that has another class of the file is in it as well: the
 * rule reads a variable there, which that class has set or taken away.
 */
export const inside = (...names: readonly string[]) => {
  const one = any(names);
  return `:where(${one}, ${one} *, :host(${one}) *)`;
};

/** The same for the classes that give one of these variables. */
export const insideThatSets = (classes: ShapeSheet["classes"], ...variables: readonly string[]) =>
  inside(
    ...Object.entries(classes)
      .filter(([, values]) => variables.some((variable) => values[variable] !== undefined))
      .map(([name]) => name),
  );

export const lines = (values: Values) =>
  Object.entries(values)
    .map(
      ([name, value]) =>
        `${name.startsWith("glowyx-") || name === "radius" ? "--" : ""}${name}: ${value};`,
    )
    .join("\n");

/** Every variable that some class of the file sets, in the order in which they first come. */
export const variablesOf = ({ classes }: Pick<ShapeSheet, "classes">): string[] => [
  ...new Set(Object.values(classes).flatMap(Object.keys)),
];

/** All of `names`, with `initial` for those that `values` doesn't have. */
export const complete = (names: readonly string[], values: Values): Values =>
  Object.fromEntries(names.map((name) => [name, values[name] ?? "initial"]));

/** Without weight, so that the theme's own value wins, and so does a class of this file beside it. */
function themeRule({ classes }: ShapeSheet, names: readonly string[]): string {
  const around = Object.entries(classes)
    .filter(([, values]) => Object.keys(values).some((name) => name !== "radius"))
    .map(([name]) => `.${name}`);
  const own = names.filter((name) => name !== "radius");
  return `:where(${around.join(", ")}) :where([class*="theme-"]) {\n${lines(complete(own, {}))}\n}`;
}

export function cssOf(sheet: ShapeSheet): string {
  const names = variablesOf(sheet);
  const classes = Object.entries(sheet.classes).map(([name, values]) =>
    whole(`${on(name)} {\n${lines(complete(names, values))}\n}`),
  );
  const about = sheet.about
    .split("\n")
    .map((line) => ` * ${line}`.trimEnd())
    .join("\n");
  return [
    `/*\n${about}\n */\n`,
    `@layer theme {\n${[
      sheet.endsAtThemes ? themeRule(sheet, names) : "",
      ...classes,
      whole(sheet.layered ?? ""),
    ]
      .filter(Boolean)
      .join("\n\n")}\n}\n`,
    whole(sheet.rules ?? ""),
  ]
    .filter(Boolean)
    .join("\n");
}

/** The end of each first comment: where the file stands and how it is used. */
export const usage = (id: string, table: string) =>
  `In the package it is glowyx-ui/themes/${id}.css, for after theme.css or styles.css.
Written by scripts/theme/presets/shape-write.ts from ${table}. Don't edit it.`;
