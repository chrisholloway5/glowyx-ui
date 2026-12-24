/**
 * The files of ready styles, `themes/effect-<name>.css`: shadows, gradients, lines, glass. Each is written
 * from a list by `node scripts/theme/effects/write.ts`, in two forms: `@utility` for Tailwind, which then
 * writes only the classes an app uses, and plain classes for an app without it, which the build puts into
 * `themes/plain/`.
 *
 * Each class counts twice in its own selector. So it wins over the shadow or the fill that a part of ours
 * has already, wherever the two stand in the sheet: `cn` doesn't know these names and keeps both.
 */
import { Features, transform } from "lightningcss";

/** Declarations, and by its selector or at-rule what stands inside. `&` is the class itself. */
export interface Styles {
  readonly [name: string]: string | Styles;
}

export interface Sheet {
  /** The name of its file, and of its entry. */
  id: string;
  /** The first comment of its file. */
  about: string;
  /** Rules that belong to no class. */
  rules?: Styles;
  /** The body of each class, by its name. */
  classes: Readonly<Record<string, Styles>>;
}

/**
 * Tailwind joins all the shadows of an element from these. An element inside must not inherit them, and
 * Tailwind only says so itself in an app that has a shadow or a ring of its own.
 */
const registered = ["--tw-shadow", "--tw-inset-shadow"];

const REGISTER: Styles = Object.fromEntries(
  registered.map((name) => [
    `@property ${name}`,
    { syntax: '"*"', inherits: "false", "initial-value": "0 0 #0000" },
  ]),
);

/** Every shadow an element can have, in Tailwind's order. Without the ring a button would lose its focus. */
export const boxShadow = ["inset-shadow", "inset-ring-shadow", "ring-offset-shadow", "ring-shadow"]
  .concat("shadow")
  .map((name) => `var(--tw-${name}, 0 0 #0000)`)
  .join(", ");

/**
 * These styles where the text runs from right to left. Only a browser without `:dir()`, Chrome before 120,
 * looks for the attribute: that takes a quote with `dir="ltr"` on an Arabic page for Arabic.
 */
export const inRtl = (styles: Styles, only = ""): Styles => ({
  [`&:where(:dir(rtl))${only}`]: styles,
  "@supports not selector(:dir(rtl))": {
    [`&:where([dir="rtl"], [dir="rtl"] *)${only}`]: styles,
  },
});

export const FORCED = "@media (forced-colors: active)";

/** The class of the wireframe mode, as often as write-css.ts says it. */
export const WIREFRAME = ".wireframe".repeat(5);

/** Whether a sheet writes one of the variables that must not be inherited. */
const writesShadows = ({ classes }: Sheet) =>
  registered.some((name) => JSON.stringify(classes).includes(`"${name}"`));

const rulesOf = (sheet: Sheet): Styles => ({
  ...(writesShadows(sheet) && REGISTER),
  ...sheet.rules,
});

function printed(styles: Styles): string {
  return Object.entries(styles)
    .map(([name, value]) =>
      typeof value === "string" ? `${name}: ${value};` : `${name} {\n${printed(value)}\n}\n`,
    )
    .join("\n");
}

/** Its rules and classes, as the file for Tailwind says them. */
const utilitiesOf = (sheet: Sheet): Styles => ({
  ...rulesOf(sheet),
  ...Object.fromEntries(
    Object.entries(sheet.classes).map(([name, body]) => [`@utility ${name}`, { "&&": body }]),
  ),
});

/** The file for an app with Tailwind. */
export const tailwindCss = (sheet: Sheet): string =>
  `/*\n${sheet.about
    .split("\n")
    .map((line) => ` * ${line}`.trimEnd())
    .join("\n")}\n */\n\n${printed(utilitiesOf(sheet))}\n`;

/** The file for an app without Tailwind: every class, for the browsers that the package is made for. */
export function plainCss(sheet: Sheet): string {
  const classes = Object.fromEntries(
    Object.entries(sheet.classes).map(([name, body]) => [`.${name}.${name}`, body]),
  );
  const version = (major: number, minor = 0) => (major << 16) | (minor << 8);
  return transform({
    filename: `${sheet.id}.css`,
    code: Buffer.from(printed({ ...rulesOf(sheet), ...classes })),
    minify: true,
    include: Features.Nesting,
    // It would guess the direction from the language, and Kurdish or a title in Latin letters goes wrong.
    exclude: Features.DirSelector,
    targets: { chrome: version(111), safari: version(16, 4), firefox: version(128) },
  }).code.toString();
}
