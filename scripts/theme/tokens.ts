/**
 * The one list of every variable, from packages/ui/src/tokens/<group>.json and, for a component's own
 * variables, from its entry. `npm run sync` writes the CSS and the names from it, and the docs' pages of
 * variables read it.
 *
 * A group is a file, `{ title, description, tokens, utilities? }`, and each token has:
 *
 * - `type`, and a `description`: a sentence on what it is for.
 * - its value. `light` and `dark`, for what changes with the mode; `value`, for what doesn't; or
 *   `derives`, an expression that stands behind the comma wherever the variable is read. Only the first
 *   two are declared, in tokens.css. A default that was declared at the root would be worked out there
 *   and stay light inside a dark part. A theme states every declared variable and no other: one that
 *   `derives` would keep the theme's value for day in a dark part, for nothing there reads it anew. So
 *   whatever a theme paints by itself has `light` and `dark`.
 *   Such an expression may read another that `derives`: its default is put in where the list is read.
 * - `theme`, [light, dark], beside `derives`: every theme paints it by itself, and these are the values a
 *   new theme begins with. The default theme leaves it to the default, so that an app that only gives
 *   --primary another value has the hover of its own colour.
 * - `wireframe`, for a declared one: its value in the wireframe mode, or both as [light, dark].
 * - `text`, the surfaces on which it is read as text (4.5:1), and `edge`, those from which it has to
 *   stand out as a line or a shape (3:1). The checks of every theme go by these.
 * - `utility: false`, for a colour that gets no Tailwind classes. All others do: `bg-<name>`. One whose name
 *   is a plain word has none: `text-link` or `text-code` may be an app's own class or size, and would change.
 * - `switch: true`, for one that only says which mode it is. Themes leave it alone and nobody counts it.
 *
 * `utilities` holds variables of Tailwind's theme that are worked out from tokens: `radius-sm`.
 *
 * What a theme paints has a plain name, as shadcn/ui names it. Every other name begins with `glowyx-`.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { isInGamut } from "../../packages/ui/src/lib/color-math.ts";
import { repo } from "../items/load.ts";

export const TOKENS = "packages/ui/src/tokens";

/**
 * What a variable holds, by which the docs draw a sample of it. A `gradient` is any
 * image that CSS draws by itself, a `keyword` a word of CSS: `solid`.
 */
export const tokenTypes = [
  "color",
  "size",
  "radius",
  "shadow",
  "time",
  "ease",
  "font",
  "number",
  "gradient",
  "keyword",
] as const;
export type TokenType = (typeof tokenTypes)[number];

export type Mode = "light" | "dark";

export interface Token {
  /** Without its dashes: "primary". */
  name: string;
  /** The name of its file, or the id of the component it belongs to. */
  group: string;
  type: TokenType;
  description: string;
  light?: string;
  dark?: string;
  value?: string;
  derives?: string;
  theme?: readonly [light: string, dark: string];
  wireframe?: string | readonly [light: string, dark: string];
  text?: readonly string[];
  edge?: readonly string[];
  utility?: false;
  switch?: true;
  /** Of a component's own: the `data-slot` of each part that it changes. */
  parts?: readonly string[];
}

export interface TokenGroup {
  id: string;
  title: string;
  description: string;
  tokens: readonly Token[];
  utilities: Readonly<Record<string, string>>;
}

const own = [
  "type",
  "description",
  "light",
  "dark",
  "value",
  "derives",
  "theme",
  "wireframe",
  "text",
  "edge",
  "utility",
  "switch",
];

/** The groups of the repository: the core first, for every theme states it, and the others by name. */
export const loadGroups = (root = repo): TokenGroup[] => withDefaults(readGroups(root));

function readGroups(root: string): TokenGroup[] {
  const folder = join(root, TOKENS);
  const files = existsSync(folder) ? readdirSync(folder) : [];
  return files
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.slice(0, -".json".length))
    .sort((a, b) => Number(b === "core") - Number(a === "core") || (a < b ? -1 : 1))
    .map((id) => {
      const { title, description, tokens, utilities } = JSON.parse(
        readFileSync(join(folder, `${id}.json`), "utf8"),
      );
      return {
        id,
        title,
        description,
        tokens: Object.entries((tokens ?? {}) as Record<string, object>).map(
          ([name, token]) => ({ ...token, name, group: id }) as Token,
        ),
        utilities: utilities ?? {},
      };
    });
}

/**
 * The same with a default behind the comma wherever an expression reads a variable that is declared nowhere:
 * `var(--primary-text)` alone would be no colour at all.
 */
export function withDefaults(groups: readonly TokenGroup[]): TokenGroup[] {
  const defaults = new Map(
    groups.flatMap(({ tokens }) => tokens.map(({ name, derives }) => [name, derives] as const)),
  );
  const full = (expression: string, path: readonly string[]): string =>
    expression.replace(/var\(--([\w-]+)\)/g, (read, name: string) => {
      const derives = defaults.get(name);
      if (derives === undefined) return read;
      if (path.includes(name)) throw new Error(`--${name} reads itself: ${path.join(", ")}`);
      return `var(--${name}, ${full(derives, [...path, name])})`;
    });
  return groups.map((group) => ({
    ...group,
    tokens: group.tokens.map((token) =>
      token.derives === undefined
        ? token
        : { ...token, derives: full(token.derives, [token.name]) },
    ),
  }));
}

/** The variables that the components name in their entries, a group for each component that has some. */
export function componentGroups(items: readonly Item[]): TokenGroup[] {
  return items.flatMap((item) => {
    const variables = "variables" in item ? (item.variables ?? []) : [];
    if (variables.length === 0) return [];
    const tokens = variables.map(
      ({ name, type = "size", default: derives, description, part = item.id }) => ({
        name: name.slice(2),
        group: item.id,
        type,
        description,
        derives,
        parts: [part].flat(),
      }),
    );
    const { id, title } = item;
    return [{ id, title, description: `Set by ${title}.`, tokens, utilities: {} }];
  });
}

/** A variable whose value stands in tokens.css. The others are read with their default behind a comma. */
export const isDeclared = (token: Token) => token.derives === undefined;

/** One that differs by day and by night, and that a theme therefore states twice. */
export const hasModes = (token: Token) => token.light !== undefined && !token.switch;

/** One that every theme states and the default theme leaves to its default. */
export const isThemed = (token: Token) => token.theme !== undefined;

/** The variables that people may set, each once. */
export const counted = (groups: readonly TokenGroup[]) =>
  groups.flatMap(({ tokens }) => tokens).filter((token) => !token.switch);

type Values = Record<string, string>;

const valuesOf = (groups: readonly TokenGroup[], of: (token: Token) => string | undefined) =>
  Object.fromEntries(
    groups
      .flatMap(({ tokens }) => tokens)
      .map((token) => [token.name, of(token)] as const)
      .filter((pair): pair is [string, string] => pair[1] !== undefined),
  );

/** The default theme, by name. What is the same in both modes is in `light` only. */
export const defaultValues = (groups: readonly TokenGroup[]): Record<Mode, Values> => ({
  light: valuesOf(groups, ({ light, value }) => light ?? value),
  dark: valuesOf(groups, ({ dark }) => dark),
});

/** What stands in for each colour that is declared nowhere and has classes, by its name. */
export const roleDefaults = (groups: readonly TokenGroup[]): Values =>
  valuesOf(groups, ({ type, derives, utility }) =>
    type === "color" && utility !== false ? derives : undefined,
  );

/** The wireframe mode in the same form. */
export const wireframeValues = (groups: readonly TokenGroup[]): Record<Mode, Values> => ({
  light: valuesOf(groups, ({ wireframe }) => [wireframe].flat()[0]),
  dark: valuesOf(groups, ({ wireframe, dark }) =>
    dark === undefined && typeof wireframe === "string" ? undefined : [wireframe].flat().at(-1),
  ),
});

export interface ThemeValues extends Record<Mode, Readonly<Values>> {
  /** What is the same by day and by night: the corners. */
  plain: Readonly<Values>;
}

/** What a theme states, with the default theme's values: where a new theme begins. */
export const startOfTheme = (groups: readonly TokenGroup[]): ThemeValues => ({
  light: valuesOf(groups, (token) => (hasModes(token) ? token.light : token.theme?.[0])),
  dark: valuesOf(groups, (token) => (hasModes(token) ? token.dark : token.theme?.[1])),
  plain: valuesOf(groups, ({ value }) => value),
});

/** The names between `var(--` and what ends them. */
const namesIn = (expression: string) =>
  Array.from(expression.matchAll(/var\(--([\w-]+)/g), ([, name = ""]) => name);

/**
 * Values of the theme that 0.1.0 was published with, a little outside sRGB. They stay as they are, for the
 * apps that have them; a new value has to be inside.
 */
const PUBLISHED: ReadonlySet<string> = new Set([
  "oklch(0.7 0.16 265)",
  "oklch(0.94 0.04 30)",
  "oklch(0.91 0.05 30)",
  "oklch(0.5 0.14 230)",
  "oklch(0.7 0.18 265)",
  "oklch(0.76 0.16 30)",
]);

function colourProblem(value: string): string | undefined {
  if (!/^oklch\([\d.]+ [\d.]+ [\d.]+(?: \/ [\d.]+)?\)$/.test(value)) {
    return `"${value}" isn't written as oklch(L C H)`;
  }
  if (!isInGamut(value) && !PUBLISHED.has(value)) {
    return `"${value}" is outside sRGB, and each browser would bring it in in its own way`;
  }
  return undefined;
}

/** What is wrong with the groups: a line for each mistake, "<file>: <what is wrong>". */
export function tokenProblems(
  groups: readonly TokenGroup[],
  components: readonly TokenGroup[] = [],
) {
  const problems: string[] = [];
  const known = new Map<string, string>();
  const all = [...groups, ...components];
  const fromEntry = new Set(components);
  const placeOf = (group: TokenGroup) =>
    fromEntry.has(group)
      ? `apps/docs/src/content/items/${group.id}.ts`
      : `${TOKENS}/${group.id}.json`;
  for (const group of all) {
    const place = placeOf(group);
    if (!group.title || !group.description)
      problems.push(`${place}: has no title or no description`);
    for (const { name } of group.tokens) {
      const other = known.get(name);
      if (other) problems.push(`${place}: --${name} is in ${other} already`);
      known.set(name, place);
    }
  }
  for (const group of all) {
    for (const token of group.tokens) {
      const say = (what: string) => problems.push(`${placeOf(group)}: --${token.name} ${what}`);
      checkToken(token, fromEntry.has(group), known, say);
    }
  }
  return problems;
}

function checkToken(
  token: Token,
  fromEntry: boolean,
  known: ReadonlyMap<string, string>,
  say: (what: string) => void,
) {
  const { name, group, type, description, light, dark, value, derives, theme, wireframe } = token;
  for (const key of Object.keys(token)) {
    if (!["name", "group", ...own, ...(fromEntry ? ["parts"] : [])].includes(key))
      say(`has a "${key}", which nothing reads`);
  }
  if (!tokenTypes.includes(type)) say(`is of the type "${type}", and there is none by that name`);
  if (!description?.endsWith(".")) say("has no sentence on what it is for, with a full stop");
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) say("isn't in small letters and dashes");
  if (fromEntry && !name.startsWith(`glowyx-${group}-`)) {
    say(`doesn't begin with --glowyx-${group}-`);
  }
  const given = [
    light !== undefined && dark !== undefined,
    value !== undefined,
    derives !== undefined,
  ];
  if (given.filter(Boolean).length !== 1 || (light === undefined) !== (dark === undefined)) {
    say('needs "light" and "dark", or "value", or "derives", and one of the three only');
    return;
  }
  const declared = isDeclared(token);
  if (declared && wireframe === undefined) say('has no "wireframe" value');
  if (!declared && wireframe !== undefined)
    say("isn't declared, so the wireframe mode can't set it");
  if (theme && (declared || theme.length !== 2)) {
    say('has "theme", which is for one that derives: its value by day and by night');
  }
  if (token.switch && !declared) say("is a switch without a value for each mode");
  if ((declared || theme) && type === "color") {
    for (const colour of [light, dark, value, ...(theme ?? []), ...[wireframe ?? []].flat()]) {
      const problem = colour === undefined ? undefined : colourProblem(colour);
      if (problem) say(problem);
    }
  }
  if (declared && [light, dark, value].some((each) => each?.includes("var("))) {
    // It would be worked out where it is declared, and stay as it is inside another mode.
    say('reads another variable: say so under "derives"');
  }
  for (const other of [...namesIn(derives ?? ""), ...(token.text ?? []), ...(token.edge ?? [])]) {
    // The fonts are the app's own: --font-mono.
    if (!known.has(other) && !other.startsWith("font-"))
      say(`names --${other}, which isn't in the list`);
  }
  if ((token.text || token.edge) && type !== "color") say("is no colour, and has partners");
}
