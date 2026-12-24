/**
 * The CSS that is written from the list of variables: tokens.css, theme.css and theme-only.css whole, and
 * the rule of a theme. How the modes and themes nest is said in the first comment of tokens.css.
 */
import { withChartText } from "./chart-text.ts";
import {
  hasModes,
  isDeclared,
  isThemed,
  type Mode,
  type ThemeValues,
  type Token,
  type TokenGroup,
} from "./tokens.ts";

const LAYER = "@layer theme";

/**
 * Two switches that everything inside inherits. In light mode the first is `initial`, so that
 * `var(--glowyx-if-light, X)` is X, and the second is empty, so that `var(--glowyx-if-dark, Y)` is nothing.
 */
export const switches: Readonly<Record<Mode, readonly string[]>> = {
  light: ["--glowyx-if-light: initial;", "--glowyx-if-dark: ;"],
  dark: ["--glowyx-if-light: ;", "--glowyx-if-dark: initial;"],
};

/** What a section in the brand's colour reads, since it gives --primary itself another value. */
const base = ["primary", "primary-foreground"];

/** The selectors of a mode, for the page and for a shadow root. */
export const selectors: Readonly<Record<Mode, readonly string[]>> = {
  light: [".dark .light", ":host(.dark) .light", ":host", ":root"],
  dark: [":host(.dark)", ".dark"],
};

const rule = (selector: readonly string[], lines: readonly string[]) =>
  `${selector.join(",\n")} {\n${lines.join("\n")}\n}`;

const declaration = ({ name }: Token, value: string) => `--${name}: ${value};`;

/** Every variable in one mode, each with the theme's value first and the default behind the comma. */
export function modeLines(tokens: readonly Token[], mode: Mode): string[] {
  return tokens
    .filter((token) => token[mode] !== undefined)
    .map((token) => {
      const value = token[mode] ?? "";
      return declaration(
        token,
        token.switch ? value : `var(--glowyx-${mode}-${token.name}, ${value})`,
      );
    });
}

/** The value that goes with the mode around it: one of the two, and nothing in place of the other. */
export const eitherWay = (light: string, dark: string) =>
  `var(--glowyx-if-light, ${light}) var(--glowyx-if-dark, ${dark})`;

/** What a theme's class gives a token: its own value for the mode that is on where the class stands. */
export const themed = (name: string) =>
  eitherWay(`var(--glowyx-light-${name})`, `var(--glowyx-dark-${name})`);

/**
 * The rule of a theme, `.theme-<name>`: a line for day and one for night for each colour, the one that
 * takes the right of the two, and then what has no mode, such as `radius`. The text on the colours of a
 * chart needn't be given.
 */
export function themeRule(
  name: string,
  { plain = {}, ...given }: Pick<ThemeValues, Mode> & Partial<ThemeValues>,
): string {
  const [light, dark] = [withChartText(given.light), withChartText(given.dark)];
  const names = Object.keys(light);
  const selector = `theme-${name}`;
  for (const [when, all, stated] of [
    ["by night", light, dark],
    ["by day", dark, light],
  ] as const) {
    const missing = Object.keys(all).filter((token) => stated[token] === undefined);
    if (missing.length > 0)
      throw new Error(`${selector} has no value ${when} for: ${missing.join(", ")}`);
  }
  return rule(
    [`:host(.${selector})`, `.${selector}`],
    [
      ...names.flatMap((token) => [
        `--glowyx-light-${token}: ${light[token]};`,
        `--glowyx-dark-${token}: ${dark[token]};`,
        `--${token}: ${themed(token)};`,
      ]),
      ...base
        .filter((token) => names.includes(token))
        .map((token) => `--glowyx-base-${token}: ${themed(token)};`),
      ...Object.entries(plain).map(([token, value]) => `--${token}: ${value};`),
    ],
  );
}

/**
 * The classes that give an element colours or corners of its own, in our CSS files. Whatever holds for all
 * that is inside, such as the wireframe mode, has to be said on these again.
 */
const CHANGERS = [
  ".dark",
  ".light",
  ...["theme", "brand", "grays", "night", "signals", "contrast", "tone", "corners"].map(
    (kind) => `[class*="${kind}-"]`,
  ),
].join(", ");

/**
 * How often each class stands in its own selector. When several are on one element, the one that is
 * there more often wins, whatever the order in which the files are imported.
 */
export const ladder = {
  theme: 1,
  brand: 2,
  grays: 2,
  signals: 2,
  night: 3,
  contrast: 4,
  wireframe: 5,
} as const;

const WIREFRAME = ".wireframe".repeat(ladder.wireframe);

function wireframeRule(tokens: readonly Token[]): string {
  return rule(
    [
      `:host(${WIREFRAME})`,
      WIREFRAME,
      `:host(${WIREFRAME}) :where(${CHANGERS})`,
      `${WIREFRAME} :where(${CHANGERS})`,
    ],
    tokens.flatMap((token) => {
      // Back to its default, which follows the grey: a theme's own would shine through.
      if (isThemed(token)) return [declaration(token, "initial")];
      // The mode's own rules set the switches, here too.
      if (token.wireframe === undefined || token.switch) return [];
      if (typeof token.wireframe === "string") return [declaration(token, token.wireframe)];
      return [declaration(token, eitherWay(...token.wireframe))];
    }),
  );
}

/** packages/ui/src/styles/tokens.css. */
export function tokensCss(groups: readonly TokenGroup[]): string {
  const all = groups.flatMap((group) => group.tokens);
  const tokens = all.filter(isDeclared);
  const painted = all.filter(isThemed);
  const always = tokens.filter((token) => token.value !== undefined);
  const mode = (which: Mode) =>
    rule(selectors[which], [
      ...(which === "light" ? ["color-scheme: light;"] : []),
      ...switches[which],
      ...modeLines(tokens, which),
      ...base
        .filter((name) => tokens.some((token) => token.name === name && hasModes(token)))
        .map((name) => `--glowyx-base-${name}: var(--${name});`),
    ]);
  return `/*
 * Glowyx UI default theme: Signal's colours with Bloom's corners.
 * Written by \`npm run sync\` from packages/ui/src/tokens. Don't edit it.
 *
 * Token names match shadcn's, plus success, warning, info, glow-1..3, glow-dark, chart-1..5, overlay
 * (the colour behind a dialog) and popup-shadow. Those last two are the foreground written out, not
 * read from --foreground: an app whose dark mode doesn't reach them must not get a white veil and glow.
 * --glow-dark is a number, not a colour: 0 in light mode and 1 in dark, for strengths that differ.
 * A popup's shadow changes colour through --popup-shadow, not through a class like shadow-red-500.
 *
 * The modes and themes nest in any order, by class alone: \`dark\` on any element, \`light\` on one inside a
 * dark part, \`theme-<name>\` on any, and the nearest wins. A theme states each colour twice, as
 * --glowyx-light-primary and --glowyx-dark-primary. The rules below read the one of their mode, or
 * else take the value behind the comma. On the theme's own class, the two switches --glowyx-if-light and
 * --glowyx-if-dark choose, which every element inherits: one is \`initial\`, so its fallback counts, and
 * the other is empty. An app can set the same two sources on :root, and every mode follows.
 * --glowyx-base-primary is the main colour as the page or the theme has it, for a section that gives
 * --primary another value. No variable is registered with @property: a registered one is worked out
 * where it is declared, and would stop following.
 *
 * In Tailwind's lowest layer, so that an app's own values win wherever they stand: in no layer, or in
 * \`@layer base\`, where an app that came from Tailwind v3 has them.
 *
 * color-scheme is for what the browser draws itself: scrollbars, date icons, autofill. In light mode
 * the app's own wins too. A <meta name="color-scheme"> loses to any rule: that app says it in its CSS
 * as well.
 *
 * :host is for styles.css inside a shadow root, where :root matches nothing. A \`dark\` class on
 * the host element, or on anything inside, turns it dark. A shadow root takes the page's theme, whose
 * sources it inherits, but starts in light mode. Values that the page sets on the host element win there.
 */

${LAYER} {
${mode("light")}

${mode("dark")}

/* The same by day and by night, so a light part inside a dark one keeps what its theme says. */
${rule(
  [":host", ":root"],
  always.map((token) => declaration(token, token.value ?? "")),
)}

/*
 * What a theme paints by itself and the default theme works out from another colour. Without a theme there
 * is no source, so these have no value, and whoever reads one takes what stands behind its own comma.
 */
${rule(
  [...selectors.light, ...selectors.dark],
  painted.map(({ name }) => `--${name}: ${themed(name)};`),
)}
}

/* In no layer: once the class is on, a color-scheme that the app gives html must not win. */
${rule(selectors.dark, ["color-scheme: dark;"])}

${rule(selectors.light.slice(0, 2), ["color-scheme: light;"])}

/*
 * Wireframe mode: the class \`wireframe\` on any element turns everything inside it grey, with square
 * corners and no shadows, light or dark as the classes for that say, which may stand on the same element,
 * outside it or inside it. It is for looking at a layout, whatever theme the page has. So it is in no
 * layer, its class counts five times, and it holds for what is inside with a class of its own too:
 * nothing in it can leave it.
 */
${wireframeRule([...tokens, ...painted])}
`;
}

/** What Tailwind makes its classes from: each colour by its name, and what the groups work out from it. */
function utilityLines(groups: readonly TokenGroup[]): string[] {
  const colours = groups
    .flatMap(({ tokens }) => tokens)
    .filter(({ type, utility }) => type === "color" && utility !== false)
    .map(({ name, derives }) => `--color-${name}: var(--${name}${derives ? `, ${derives}` : ""});`);
  const others = groups.flatMap(({ utilities }) =>
    Object.entries(utilities).map(([name, value]) => `--${name}: ${value};`),
  );
  return [
    ...colours,
    "/* Multiples, so that a --radius of 0 makes all four steps square. */",
    ...others,
  ];
}

/** Tailwind's steps of text, in rem. The first three stop at 12px, however small the factor. */
const TEXT_STEPS = {
  xs: 0.75,
  sm: 0.875,
  base: 1,
  lg: 1.125,
  xl: 1.25,
  "2xl": 1.5,
  "3xl": 1.875,
  "4xl": 2.25,
  "5xl": 3,
  "6xl": 3.75,
  "7xl": 4.5,
  "8xl": 6,
  "9xl": 8,
};

const textLines = Object.entries(TEXT_STEPS).map(([step, rem], at) => {
  // The size behind the comma is for an app without that step, as after `--text-*: initial`, and for the
  // first versions of Tailwind 4.0, which don't know `inline`. Both would stop the build without it.
  const own = `--theme(--text-${step} inline, ${rem}rem)`;
  const size = `calc(${own} * var(--glowyx-type-scale, 1) * var(--glowyx-type-base, 1))`;
  return `--text-${step}: ${at < 3 ? `max(0.75rem, ${size})` : size};`;
});

/**
 * Where they are worked out anew: a class such as `letters-large`, and a theme inside one, which may have a
 * factor too. Not every `theme-…`: apps have such classes, and sizes of their own in plain CSS, as
 * `:root { --text-sm: 0.8rem }`, which would be lost there.
 */
const letters = ':is([class^="letters-"], [class*=" letters-"])';
const scaledParts = [`:host(${letters})`, letters].flatMap((part) => [
  part,
  `${part} [class*="theme-"]`,
]);

/** The linter's word for the two sheets below, in their first line. */
const LINT =
  "/* biome-ignore-all lint/correctness/noMissingVarFunction: --theme() takes the name alone. */";

/**
 * What both ways into Tailwind have: the tokens, the names that its classes are made from, and its text
 * sizes for a part with a factor of its own. scope-css.ts leaves those out of styles.css.
 */
function themeLines(groups: readonly TokenGroup[]): string {
  return `@import "./tokens.css";

/* Default: a colour or corner that the app gives in a @theme of its own wins, before or after this. */
@theme default inline {
${utilityLines(groups).join("\n")}
}

/*
 * Tailwind works its text sizes out once, on the root. A part with a factor of its own, such as
 * \`letters-large\`, gets them anew, and so does a theme inside it: the sizes of your \`@theme\`, times the
 * reader's factor and the theme's.
 */
${LAYER} {
${rule(scaledParts, textLines)}
}`;
}

/** packages/ui/src/styles/theme.css. */
export function themeCss(groups: readonly TokenGroup[]): string {
  return `${LINT}
/*
 * Tailwind v4 route: \`@import "tailwindcss"; @import "glowyx-ui/theme.css";\`
 * Adds the tokens and the token utilities (bg-primary, rounded-lg …), and tells
 * Tailwind to scan this package for class names. The app's own \`dark:\` classes
 * keep following whatever they followed: ours read the tokens instead.
 *
 * Written by \`npm run sync\` from packages/ui/src/tokens. Don't edit it.
 */
${themeLines(groups)}

/*
 * The classes of every component. Not in one line for the whole folder: that one counts in node_modules
 * alone, and the package may be a folder of the app. The icons are path data and nothing else: their one
 * class is in lib. theme-only.css has the same theme, and isn't imported here for its last line, which
 * stops Tailwind 4.0.
 */
@source "./components/charts/*.js";
@source "./components/effects/*.js";
@source "./components/icons/*.js";
@source "./components/ui/*.js";
@source "./hooks/*.js";
@source "./lib/*.js";
`;
}

/** packages/ui/src/styles/theme-only.css. */
export function themeOnlyCss(groups: readonly TokenGroup[]): string {
  return `${LINT}
/*
 * The theme without the classes of any component, for a Tailwind v4 app that wants no more CSS than
 * it needs: \`@import "tailwindcss"; @import "glowyx-ui/theme-only.css";\`, and below them one \`@source\`
 * line for each component it uses, which stands on that component's page in the docs.
 *
 * Written by \`npm run sync\` from packages/ui/src/tokens. Don't edit it.
 */
${themeLines(groups)}

/*
 * A line for one file makes Tailwind read every other file in the same folder too, unless the app
 * says \`source(none)\`. This keeps them out, and the app's lines, which come later, bring theirs back.
 */
@source not "./";
`;
}
