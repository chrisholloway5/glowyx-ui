/** What `npm run sync` writes in TypeScript from the list of variables: the package's names, the docs' table. */
import { byPath, type Library, SOURCES } from "../items/library.ts";
import {
  componentGroups,
  counted,
  isDeclared,
  loadGroups,
  type Token,
  type TokenGroup,
} from "./tokens.ts";

/** Every group: the files of src/tokens, and the components with variables of their own. */
export const groupsOf = (library: Library): TokenGroup[] => [
  ...loadGroups(library.root),
  ...componentGroups(library.items),
];

/** Which colours are used on which, of those that a theme states. The others are mixed where they're used. */
export function pairsOf(groups: readonly TokenGroup[]) {
  const declared = groups.flatMap(({ tokens }) => tokens).filter(isDeclared);
  const states = new Set(declared.map(({ name }) => name));
  const pairs = (token: Token, use: "text" | "edge") =>
    (token[use] ?? [])
      .filter((surface) => states.has(surface))
      .map((surface) => ({ text: `--${token.name}`, surface: `--${surface}`, use }));
  return [
    ...declared.flatMap((token) => pairs(token, "text")),
    ...declared.flatMap((token) => pairs(token, "edge")),
  ];
}

/** packages/ui/src/lib/token-source.ts. */
export function tokenSource(library: Library): string {
  const groups = groupsOf(library);
  const names = counted(groups).map(({ name }) => `--${name}`);
  return `/** Every variable that an app or a theme may set, as CSS and React's \`style\` take it. */
export const tokenNames = ${JSON.stringify(names)} as const;

/** The name of a variable, with its dashes: "--primary". */
export type TokenName = (typeof tokenNames)[number];

/** Two colours of a theme that are seen on one another. */
export interface ThemePair {
  /** The colour of the text, the line or the shape. */
  text: TokenName;
  /** What it is seen on. */
  surface: TokenName;
  /** \`text\` needs a contrast of 4.5, an \`edge\` 3. */
  use: "text" | "edge";
}

/** Every pair that has to stand out in a theme, and in each of its modes. */
export const themePairs: readonly ThemePair[] = ${JSON.stringify(pairsOf(groups))};`;
}

/** apps/docs/src/lists/tokens.ts: a row for each variable, in its group. */
export function tokensList(library: Library): string {
  const groups = groupsOf(library).map(({ id, title, description, tokens }) => ({
    id,
    title,
    description,
    tokens: tokens
      .filter((token) => !token.switch)
      .map(({ name, type, description: what, light, dark, value, derives }) => ({
        name: `--${name}`,
        type,
        description: what,
        light,
        dark,
        value,
        derives,
      })),
  }));
  return `export interface TokenRow {
  name: string;
  type: "color" | "size" | "radius" | "shadow" | "time" | "ease" | "font" | "number" | "gradient" | "keyword";
  description: string;
  /** The default theme's, for one that changes with the mode. */
  light?: string;
  dark?: string;
  /** The default theme's, for one that doesn't. */
  value?: string;
  /** What stands in for it where it is read, for one that nobody declares until an app does. */
  derives?: string;
}

export interface TokenRows {
  /** The name of its file in packages/ui/src/tokens, or the id of a component. */
  id: string;
  title: string;
  description: string;
  tokens: readonly TokenRow[];
}

/** Every variable that an app may set, by group. */
export const tokenGroups: readonly TokenRows[] = ${JSON.stringify(groups)};`;
}

/** A theme's source for a mode, a step of a colour scale or the text on it, and a named style. */
const OWN_VALUE =
  /--glowyx-(?:(?:light|dark)-[\w-]+|[a-z]+-(?:a?\d+|on))\s*:|@utility\s(?!radial-|shadow-(?:step|role|inset)-)/g;

/**
 * How many variables there are, each once however many modes it has, and how many ready values and styles
 * for them: each colour of a theme by day and by night, the wireframe mode's, each step of a colour scale,
 * and each `@utility`, which is how a file names a shadow or a gradient. A second class for the same style
 * isn't counted: a gradient from a point, and the theme's own shadows, which are variables already.
 */
export function themeCounts(library: Library) {
  const groups = groupsOf(library);
  const tokens = groups.flatMap((group) => group.tokens).filter(isDeclared);
  const colours = tokens.filter(({ type }) => type === "color");
  const inFiles = [`${SOURCES}/themes`, `${SOURCES}/styles/colors`]
    .flatMap((folder) => library.files(folder))
    .filter((path) => path.endsWith(".css"))
    .sort(byPath)
    .reduce((sum, path) => {
      const css = library.read(path).replace(/\/\*[\s\S]*?\*\//g, "");
      return sum + (css.match(OWN_VALUE) ?? []).length;
    }, 0);
  // Day and night, of the default theme and of the wireframe mode.
  return { variables: counted(groups).length, styles: colours.length * 4 + inFiles };
}
