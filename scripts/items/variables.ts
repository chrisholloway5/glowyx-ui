/**
 * Every CSS variable that an app may set: the theme's, the text styles', and those that a piece's
 * entry names under `variables`. The pages of variables, their number and the search read this.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { sourceOf } from "../../apps/docs/src/content/source-file.ts";
import { parseTokens, parseWireframe } from "../registry/lib.ts";
import { repo } from "./load.ts";
import { textWords, themeWords } from "./variable-words.ts";

/** What a variable holds. The pages draw a sample by it. */
export type VariableType =
  "color" | "size" | "radius" | "shadow" | "time" | "ease" | "font" | "number" | "keyword";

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

/** A file of packages/ui/src/tokens, as far as it is read here. */
interface TokenFile {
  title: string;
  description?: string;
  tokens: Readonly<
    Record<
      string,
      {
        type: VariableType;
        description: string;
        light?: string;
        dark?: string;
        value?: string;
        derives?: string;
        wireframe?: string | readonly [light: string, dark: string];
        /** It only says which mode it is. Nobody sets it. */
        switch?: boolean;
      }
    >
  >;
}

/** The file with what a theme paints. Its variables stand in several groups, and every other file is one. */
const CORE = "core";

const tokensFolder = (root: string) => join(root, "packages", "ui", "src", "tokens");

function tokenFiles(root: string): [id: string, file: TokenFile][] {
  const folder = tokensFolder(root);
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => [
      name.slice(0, -".json".length),
      JSON.parse(readFileSync(join(folder, name), "utf8")) as TokenFile,
    ]);
}

interface GroupWords {
  title: string;
  /** What its variables are for, in a sentence. */
  lead: string;
}

const first: Readonly<Record<string, GroupWords>> = {
  colors: {
    title: "Colours",
    lead: "What every component is painted with. Each fill has a colour for the text on it.",
  },
  charts: {
    title: "Chart colours",
    lead: "The series of every chart, in the order they are used.",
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
const last: Readonly<Record<string, GroupWords>> = {
  components: {
    title: "Components",
    lead: "What a single component can have set beside the theme, on it or on anything round it.",
  },
};

/** The groups with their words, in the order of their pages. */
export function groupWords(root = repo): Readonly<Record<VariableGroup, GroupWords>> {
  const files = tokenFiles(root).filter(([id]) => id !== CORE);
  return {
    ...first,
    ...Object.fromEntries(
      files.map(([id, { title, description = "" }]) => [id, { title, lead: description }]),
    ),
    ...last,
  };
}

/** The groups in the order of their pages. Each one's id is the end of its page's address. */
export const variableGroups: Readonly<Record<VariableGroup, string>> = Object.fromEntries(
  Object.entries(groupWords()).map(([id, { title }]) => [id, title]),
);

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

/** It says which mode the page is in, and isn't there to be set. */
const isSwitch = (name: string) => name === "glow-dark";

const typeOf = (name: string, value: string): VariableType => {
  if (name === "radius") return "radius";
  if (name.endsWith("shadow")) return "shadow";
  return /^-?[\d.]+$/.test(value) ? "number" : "color";
};

/** `null` for what is as it was before. */
const other = (value: string | undefined, before: string | undefined) =>
  value === undefined || value === before ? null : value;

/** The rows of the theme. A made-up library in a test may have no file, or an empty one. */
function themeRows(css: string): VariableRow[] {
  if (!css.trim()) return [];
  const { light, dark } = parseTokens(css);
  const wireframe = parseWireframe(css);
  return Object.entries(light)
    .filter(([name]) => !isSwitch(name))
    .map(([name, value]) => ({
      name: `--${name}`,
      group: groupOf(name),
      type: typeOf(name, value),
      what: themeWords[name] ?? `${words(name)}.`,
      light: value,
      dark: other(dark[name], value),
      wireframe: other(wireframe.light[name], value),
      wireframeDark: other(wireframe.dark[name], wireframe.light[name] ?? value),
      usedBy: [],
    }));
}

/** The rows of the files in packages/ui/src/tokens. */
const tokenRows = (files: readonly [string, TokenFile][]): VariableRow[] =>
  files.flatMap(([id, { tokens }]) =>
    Object.entries(tokens)
      .filter(([, token]) => !token.switch)
      .map(([name, { type, description, light, dark, value, derives, wireframe }]): VariableRow => {
        const day = light ?? value ?? derives ?? "";
        const [grey, greyDark] = typeof wireframe === "object" ? wireframe : [wireframe, wireframe];
        return {
          name: `--${name}`,
          group: id === CORE ? groupOf(name) : id,
          type,
          what: description,
          light: day,
          dark: other(dark, day),
          wireframe: other(grey, day),
          wireframeDark: other(greyDark, grey),
          usedBy: [],
        };
      }),
  );

/** The rows of the text styles, in the scale that a page has without a class. */
function textRows(css: string): VariableRow[] {
  const standard = /\.type-standard\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
  return [...standard.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)].map(([, name = "", value = ""]) => {
    const own = name.replace("glowyx-text-", "");
    return {
      name: `--${name}`,
      group: "text",
      type: /-(?:line|weight)$/.test(name) ? "number" : "size",
      what: textWords(own) || `${words(own)}.`,
      light: value.trim(),
      dark: null,
      wireframe: null,
      wireframeDark: null,
      usedBy: [],
    };
  });
}

/** A piece's own variable, in either form that an entry has for them. */
interface OwnVariable {
  name: string;
  type?: VariableType;
  default: string;
  what: string;
}

function ownVariables(item: Item): readonly OwnVariable[] | undefined {
  const given: unknown = "variables" in item ? item.variables : undefined;
  if (!given) return undefined;
  if (Array.isArray(given)) {
    return (given as (Omit<OwnVariable, "what"> & { description: string })[]).map(
      ({ description, ...variable }) => ({ ...variable, what: description }),
    );
  }
  return Object.entries(given as Record<string, Omit<OwnVariable, "name">>).map(
    ([name, variable]) => ({ name, ...variable }),
  );
}

/**
 * The variables of its own that a piece's source reads with something behind the comma and sets
 * nowhere: those that an app may set. One that it sets itself is a way of its own to a value.
 */
export function settableIn(source: string, id: string): string[] {
  const read = new RegExp(`\\(\\s*(--glowyx-${id}-[\\w-]+)\\s*,`, "g");
  const names = new Set([...source.matchAll(read)].flatMap(([, name]) => (name ? [name] : [])));
  return [...names].filter((name) => !new RegExp(`${name}["'\\]]*\\s*:`).test(source)).sort();
}

function ownRows(items: readonly Item[], root: string): VariableRow[] {
  const problems: string[] = [];
  const rows = items.flatMap((item) => {
    const own = ownVariables(item);
    if (!own) return [];
    const source = sourceOf(item);
    const path = source && join(root, source);
    const names = new Set(own.map(({ name }) => name));
    if (path && existsSync(path)) {
      for (const name of settableIn(readFileSync(path, "utf8"), item.id)) {
        if (!names.has(name)) problems.push(`${item.id}: its variables don't say what ${name} is`);
      }
    }
    return own.map(
      ({ name, type = "size", default: light, what }): VariableRow => ({
        name: name as `--${string}`,
        group: "components",
        type,
        what,
        light,
        dark: null,
        wireframe: null,
        wireframeDark: null,
        usedBy: [item.id],
      }),
    );
  });
  if (problems.length > 0) throw new Error(problems.join("\n"));
  return rows;
}

export function variableRows(items: readonly Item[], root = repo): readonly VariableRow[] {
  const read = (file: string) => {
    const path = join(root, "packages", "ui", "src", "styles", file);
    return existsSync(path) ? readFileSync(path, "utf8") : "";
  };
  const files = tokenFiles(root);
  // Once there is a list of what a theme paints, its CSS is written from it.
  const listed = files.some(([id]) => id === CORE);
  return [
    ...(listed ? [] : themeRows(read("tokens.css"))),
    ...tokenRows(files),
    ...textRows(read("type-scale.css")),
    ...ownRows(items, root),
  ];
}
