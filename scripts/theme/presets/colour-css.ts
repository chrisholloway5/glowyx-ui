/**
 * What the files of the colour presets and modes share: `preset-brand`, `preset-gray`, `preset-night`,
 * `mode-contrast` and `mode-signals` in packages/ui/src/themes. colour-files.ts writes them.
 *
 * Each class sets the sources that tokens.css reads, --glowyx-light-<name> and --glowyx-dark-<name>, and the
 * token itself, as a theme's class does. How often a class stands in its own selector says who wins on one
 * element: `ladder` in ../write-css.ts.
 */

/** A class as often as the ladder says, alone and on the host element of a shadow root. */
export const onElement = (name: string, times: number): string[] => {
  const counted = `.${name}`.repeat(times);
  return [`:host(${counted})`, counted];
};

/**
 * Any of these classes, counted twice, with each name said once. The first half is only there to count: by
 * itself it would find an app's own `brand-logo` as well.
 */
export const onAny = (beginning: string, names: readonly string[]): string[] => {
  const any = `[class*="${beginning}"]:is(${names.map((name) => `.${name}`).join(", ")})`;
  return [`:host(${any})`, any];
};

/**
 * What has a class of one of these kinds, `theme-<name>` or `brand-<name>`. Only a name that begins so: in an
 * app with Tailwind, `bg-brand-500` and `backdrop-contrast-125` have the word in them too.
 */
export const ofKind = (...kinds: readonly string[]): string =>
  kinds.flatMap((kind) => [`[class^="${kind}-"]`, `[class*=" ${kind}-"]`]).join(", ");

/**
 * Keeps a rule whole that mixes colours. Tailwind gives every `color-mix()` two rules of its own, one of
 * them for older browsers than it supports itself, unless this stands around it. The fifty colours of a
 * night became two hundred rules, and each of them is tried on every element of a page.
 */
export const whole = (css: string): string =>
  css.includes("color-mix(") ? `@supports (color: color-mix(in lab, red, red)) {\n${css}\n}` : css;

export const rule = (selectors: readonly string[], lines: readonly string[]) =>
  whole(`${selectors.join(",\n")} {\n${lines.join("\n")}\n}`);

/** A file: what it is for, and its rules in the layer of the themes. */
export const sheet = (about: string, rules: readonly string[]) =>
  `/*\n${about
    .trim()
    .split("\n")
    .map((line) => ` * ${line}`.trimEnd())
    .join("\n")}\n */\n@layer theme {\n${rules.join("\n\n")}\n}\n`;

/** The two sources of a token, by day and by night. */
export const sources = (name: string, light: string, dark: string) => [
  `--glowyx-light-${name}: ${light};`,
  `--glowyx-dark-${name}: ${dark};`,
];
