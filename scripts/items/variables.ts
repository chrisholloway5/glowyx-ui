/**
 * Every CSS variable that an app may set: the theme's, the text styles', and those that a piece's
 * entry names under `variables`. The pages of variables, their number and the search read this.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { parseTokens, parseWireframe } from "../registry/lib.ts";
import { repo } from "./load.ts";

export interface VariableRow {
  name: `--${string}`;
  /** One of `variableGroups`. */
  group: VariableGroup;
  what: string;
  light: string;
  /** `null`: the same as light. */
  dark: string | null;
  /** `null`: the same as light. */
  wireframe: string | null;
  /** Ids, for a component's own variables. */
  usedBy: readonly string[];
}

/** The groups in the order of their pages. Each one's id is the end of its page's address. */
export const variableGroups = {
  colors: "Colours",
  charts: "Chart colours",
  glow: "Glow",
  shape: "Corners and shadows",
  text: "Text styles",
  components: "Components",
} as const;
export type VariableGroup = keyof typeof variableGroups;

const groupOf = (token: string): VariableGroup => {
  if (token.startsWith("chart-")) return "charts";
  if (token.startsWith("glow-")) return "glow";
  if (token === "radius" || token.endsWith("shadow")) return "shape";
  return "colors";
};

/** "card-foreground" as "Card foreground". */
const words = (id: string) => {
  const text = id.replaceAll("-", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** The rows of the theme. A made-up library in a test may have no file, or an empty one. */
function themeRows(css: string): VariableRow[] {
  if (!css.trim()) return [];
  const { light, dark } = parseTokens(css);
  const wireframe = parseWireframe(css).light;
  const other = (value: string | undefined, name: string) =>
    value === undefined || value === light[name] ? null : value;
  return Object.entries(light).map(([name, value]) => ({
    name: `--${name}`,
    group: groupOf(name),
    what: words(name),
    light: value,
    dark: other(dark[name], name),
    wireframe: other(wireframe[name], name),
    usedBy: [],
  }));
}

/** The rows of the text styles, in the scale that a page has without a class. */
function textRows(css: string): VariableRow[] {
  const standard = /\.type-standard\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
  return [...standard.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)].map(([, name = "", value = ""]) => ({
    name: `--${name}`,
    group: "text",
    what: words(name.replace("glowyx-text-", "")),
    light: value.trim(),
    dark: null,
    wireframe: null,
    usedBy: [],
  }));
}

const ownRows = (items: readonly Item[]): VariableRow[] =>
  items.flatMap((item) =>
    "variables" in item && item.variables
      ? Object.entries(item.variables).map(
          ([name, { default: light, what }]): VariableRow => ({
            name: name as `--${string}`,
            group: "components",
            what,
            light,
            dark: null,
            wireframe: null,
            usedBy: [item.id],
          }),
        )
      : [],
  );

export function variableRows(items: readonly Item[], root = repo): readonly VariableRow[] {
  const read = (file: string) => {
    const path = join(root, "packages", "ui", "src", "styles", file);
    return existsSync(path) ? readFileSync(path, "utf8") : "";
  };
  return [...themeRows(read("tokens.css")), ...textRows(read("type-scale.css")), ...ownRows(items)];
}
