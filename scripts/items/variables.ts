/**
 * Every CSS variable that an app may set, as the pages of variables show them: those of
 * packages/ui/src/tokens, and those that a piece's entry names under `variables`. The pages of variables,
 * their number and the search read this.
 */
import type { Item } from "../../apps/docs/src/content/item.ts";
import { categories, hasPage } from "../../apps/docs/src/content/kinds.ts";
import {
  componentGroups,
  loadGroups,
  type Token,
  type TokenGroup,
  type TokenType,
} from "../theme/tokens.ts";
import { repo } from "./load.ts";

/** What a variable holds. The pages draw a sample by it. */
export type VariableType = TokenType;

export interface VariableRow {
  name: `--${string}`;
  /** One of `variableGroups`. */
  group: VariableGroup;
  type: VariableType;
  what: string;
  light: string;
  /** `null`: the same as light. */
  dark: string | null;
  /** `null`: the same as light. */
  wireframe: string | null;
  /** By night. `null`: the same as `wireframe`. */
  wireframeDark: string | null;
  /** Ids, for a component's own variables. */
  usedBy: readonly string[];
}

/** The id of a group: the end of its page's address. */
export type VariableGroup = string;

interface GroupWords {
  title: string;
  /** What its variables are for, in a sentence. */
  lead: string;
}

/** The file with what a theme paints. Its variables stand in several groups, and every other file is one. */
const CORE = "core";

/** The groups that core.json is in, and those that say more here than in their file. */
const own: Readonly<Record<string, GroupWords>> = {
  colors: {
    title: "Colours",
    lead: "What every component is painted with. Each fill has a colour for the text on it.",
  },
  charts: {
    title: "Chart colours",
    lead: "The series of every chart in the order they are used, two scales, the text that reads on each of them, and the parts of a chart by name.",
  },
  glow: { title: "Glow", lead: "The three lights that the effects mix." },
  shape: {
    title: "Corners and shadows",
    lead: "One corner that all others follow, and the shadow of what floats.",
  },
  text: {
    title: "Text styles",
    lead: "The styles of the type scale, each with a size, a line height, a letter spacing and a weight.",
  },
};

/** The variables of single components, by category: all on one page would weigh more with each that comes. */
const componentGroup = (category: string): VariableGroup => `components-${category}`;
const componentWords = Object.entries(categories).map(
  ([id, title]): [VariableGroup, GroupWords] => [
    componentGroup(id),
    {
      title: `Components: ${title}`,
      lead: "What a single component can have set beside the theme, on it or on anything round it.",
    },
  ],
);

/** The order of the pages: what people set most comes first. Any other file follows, by name. */
const order = [
  "colors",
  "tones",
  "roles",
  "charts",
  "chart-shapes",
  "glow",
  "shape",
  "effects",
  "layout",
  "text",
  "type",
  "motion",
  "layers",
  "code-colors",
  "sidebar",
];
const placeOf = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);

/** A file's group, whose id is the end of its page's address. */
const groupOfFile = (id: string): VariableGroup => (id === "text-styles" ? "text" : id);

const groupOf = ({ name, group }: Token): VariableGroup => {
  if (group !== CORE) return groupOfFile(group);
  if (name.startsWith("chart-")) return "charts";
  if (name.startsWith("glow-")) return "glow";
  if (name === "radius" || name.endsWith("shadow")) return "shape";
  return "colors";
};

/** The variables of a group that somebody may set. A switch only says which mode it is. */
const settable = ({ tokens }: TokenGroup) => tokens.filter((token) => !token.switch);

/** The groups with their words, in the order of their pages. */
export function groupWords(root = repo): Readonly<Record<VariableGroup, GroupWords>> {
  const groups = loadGroups(root);
  const ids = [...new Set(groups.flatMap((group) => settable(group).map(groupOf)))];
  const files = new Map(groups.map((group) => [groupOfFile(group.id), group]));
  const wordsOf = (id: string): GroupWords => {
    const { title = id, description = "" } = files.get(id) ?? {};
    return own[id] ?? { title, lead: description };
  };
  return Object.fromEntries([
    ...ids
      .sort((a, b) => placeOf(a) - placeOf(b) || (a < b ? -1 : 1))
      .map((id) => [id, wordsOf(id)] as const),
    ...componentWords,
  ]);
}

/** The groups in the order of their pages. Each one's id is the end of its page's address. */
export const variableGroups: Readonly<Record<VariableGroup, string>> = Object.fromEntries(
  Object.entries(groupWords()).map(([id, { title }]) => [id, title]),
);

/** `null` for what is as it was before. */
const other = (value: string | undefined, before: string | undefined) =>
  value === undefined || value === before ? null : value;

function rowOf(token: Token, group: VariableGroup, usedBy: readonly string[] = []): VariableRow {
  const { name, type, description, light, dark, value, derives, wireframe } = token;
  const day = light ?? value ?? derives ?? "";
  const [grey, greyDark] = [wireframe ?? []].flat();
  return {
    name: `--${name}`,
    group,
    type,
    what: description,
    light: day,
    dark: other(dark, day),
    wireframe: other(grey, day),
    wireframeDark: other(greyDark, grey),
    usedBy,
  };
}

/** Every row. scripts/theme/tokens.test.ts checks that no source reads a variable that isn't in the list. */
export function variableRows(items: readonly Item[], root = repo): readonly VariableRow[] {
  const category = new Map(items.filter(hasPage).map((item) => [item.id, item.category]));
  return [
    ...loadGroups(root).flatMap((group) =>
      settable(group).map((token) => rowOf(token, groupOf(token))),
    ),
    ...componentGroups(items).flatMap((group) =>
      settable(group).map((token) =>
        rowOf(token, componentGroup(category.get(group.id) ?? "hooks"), [group.id]),
      ),
    ),
  ];
}
