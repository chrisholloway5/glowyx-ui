/** The lists that the docs site reads, apps/docs/src/lists. */
import { posix } from "node:path";
import type { Item, Kind } from "../../apps/docs/src/content/item.ts";
import { categories, kinds, type ThemeSort, themeSort } from "../../apps/docs/src/content/kinds.ts";
import { countLooks } from "../../apps/docs/src/content/variants.ts";
import { categories as iconCategories } from "../icons/drawing.ts";
import { styles as iconStyles } from "../icons/styles.ts";
import { byPath, type Library, neededFiles } from "../items/library.ts";
import { groupWords, variableRows } from "../items/variables.ts";
import { themeCounts } from "../theme/write-lists.ts";

/** "alert-dialog" as "AlertDialog". */
export const pascal = (id: string) =>
  id.replace(/(?:^|-)([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());

export const camel = (id: string) =>
  id.replace(/-([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());

/** An object with these keys. The formatter takes the quotes off where they aren't needed. */
const object = (rows: readonly (readonly [string, string])[]) =>
  `{\n${rows.map(([key, value]) => `${JSON.stringify(key)}: ${value},\n`).join("")}}`;

/**
 * All entries, in order. They are the arguments of a call and not an array: every entry has a type of
 * its own, and from about a thousand on TypeScript won't join them into the type of one array.
 */
export function itemsList({ items }: Library): string {
  // The word at the end is for `switch`, which the language has already.
  const name = ({ id }: Item) => `${camel(id)}Item`;
  return `import type { Item } from "../content/item.ts";
${items.map((item) => `import ${name(item)} from "../content/items/${item.id}.ts";`).join("\n")}

/** Every piece, in the order of every list. For server code and tests: a page that sends it to the browser sends everything. */
export const items = listOf(${items.map(name).join(", ")});

function listOf(...items: Item[]): readonly Item[] {
  return items;
}`;
}

/** Every example that a piece names, by name. */
export function exampleNames({ items }: Library): string[] {
  return items.flatMap((item) => ("examples" in item ? [...item.examples] : [])).sort(byPath);
}

/** Each opens when somebody asks for it, so that a page loads its own alone. */
export function examplesList(library: Library): string {
  const rows = exampleNames(library).map(
    (name) => [name, `() => import("../examples/${name}.tsx")`] as const,
  );
  return `import type { ComponentType } from "react";

/** Every example that a piece names. */
export const examples = ${object(rows)} as const satisfies Readonly<Record<string, () => Promise<{ default: ComponentType }>>>;`;
}

const drawn = ({ items }: Library) =>
  items
    .filter((item) => "variants" in item && item.variants !== null)
    .map(({ id }) => id)
    .sort(byPath);

export function variantsList(library: Library): string {
  const rows = drawn(library).map((id) => [id, `() => import("../variants/${id}.tsx")`] as const);
  return `import type { ComponentType } from "react";

/** What draws one combination of a piece's variants, for each piece that has some. */
export const drawings = ${object(rows)} as const satisfies Readonly<Record<string, () => Promise<{ default: ComponentType<never> }>>>;`;
}

export function blocksList({ items }: Library): string {
  const rows = items
    .filter(({ kind }) => kind === "block")
    .map(({ id }) => id)
    .sort(byPath)
    .map(
      (id) =>
        [
          id,
          `() => import("../blocks/${id}/${id}.tsx").then((file) => ({ default: file.${pascal(id)} }))`,
        ] as const,
    );
  return `import type { ComponentType } from "react";

/** The component of each block. */
export const blocks = ${object(rows)} as const satisfies Readonly<Record<string, () => Promise<{ default: ComponentType }>>>;`;
}

export function filesList(library: Library): string {
  const needed = neededFiles(library);
  const rows = library.items
    .filter(({ kind }) => kind !== "lib")
    .map(({ id }) => id)
    .sort(byPath)
    .map((id) => [id, needed(id)] as const)
    .filter(([, files]) => files.length > 0)
    .map(([id, files]) => [id, JSON.stringify(files)] as const);
  return `/**
 * Every file of the package that a piece needs, itself first, then by path: from packages/ui/src,
 * without an ending. A template's own files aren't in the package, so it has only what they import.
 */
export const files: Readonly<Record<string, readonly string[]>> = ${object(rows)};`;
}

const ICONS = "packages/ui/icons";

/** The file of each icon. The folder parts/ holds shapes that several of them share. */
export const drawingFiles = ({ files }: Pick<Library, "files">) =>
  files(ICONS).filter((path) => path.endsWith(".json") && posix.dirname(path) === ICONS);

/** How many drawings each category of icons has, for those that have some. */
function iconsByCategory({ files, read }: Pick<Library, "files" | "read">) {
  const found = drawingFiles({ files }).map(
    (path) => (JSON.parse(read(path)) as { category: string }).category,
  );
  return iconCategories
    .map((id) => [id, found.filter((category) => category === id).length] as const)
    .filter(([, count]) => count > 0);
}

const variablesByGroup = ({ items, root }: Pick<Library, "items" | "root">) => {
  const rows = variableRows(items, root);
  return Object.entries(groupWords(root))
    .map(([id, { title }]) => [id, title, rows.filter(({ group }) => group === id).length] as const)
    .filter(([, , count]) => count > 0);
};

const sum = (numbers: readonly number[]) => numbers.reduce((total, number) => total + number, 0);

/** "ai" as "AI", "arrows" as "Arrows". */
const iconTitle = (id: string) => (id === "ai" ? "AI" : id.charAt(0).toUpperCase() + id.slice(1));

/** The groups with pages of their own that aren't made of pieces. */
export function groupsList(library: Library): string {
  const icons = iconsByCategory(library).map(
    ([id, count]) => [id, JSON.stringify({ title: iconTitle(id), count })] as const,
  );
  const variables = variablesByGroup(library).map(
    ([id, title, count]) => [id, JSON.stringify({ title, count })] as const,
  );
  return `interface Group { title: string; count: number }

/** The categories of the drawn icons, by the end of each one's address. */
export const iconGroups: Readonly<Record<string, Group>> = ${object(icons)};

/** The groups of CSS variables, by the end of each one's address. */
export const variableGroups: Readonly<Record<string, Group>> = ${object(variables)};`;
}

export interface Counts {
  components: number;
  looks: number;
  kinds: Record<Kind, number>;
  categories: Record<keyof typeof categories, number>;
  pairings: number;
  themes: Record<ThemeSort, number>;
}

export function countsOf({ items }: Pick<Library, "items">): Counts {
  const count = (fits: (item: Item) => boolean) => items.filter(fits).length;
  const each = <Key extends string>(keys: object, fits: (item: Item, key: string) => boolean) =>
    Object.fromEntries(
      Object.keys(keys).map((key) => [key, count((item) => fits(item, key))]),
    ) as Record<Key, number>;
  const sorts = { theme: 0, preset: 0, mode: 0, style: 0 } satisfies Record<ThemeSort, number>;
  return {
    components: count(({ kind }) => ["component", "chart", "effect", "icon"].includes(kind)),
    looks: items.reduce((all, item) => all + countLooks(item), 0),
    kinds: each(kinds, (item, kind) => item.kind === kind),
    categories: each(categories, (item, key) => item.kind !== "lib" && item.category === key),
    pairings: count((item) => item.kind === "font" && item.pairing !== undefined),
    themes: each(sorts, (item, sort) => item.kind === "theme" && themeSort(item.id) === sort),
  };
}

export function countsList(library: Library): string {
  const { components, looks, pairings, themes, ...more } = countsOf(library);
  const drawings = sum(iconsByCategory(library).map(([, count]) => count));
  const { variables, styles } = themeCounts(library);
  return `/** What the library holds. */
export const counts = {
  /** Components, charts, effects and animated icons. */
  components: ${components},
  /** Each of them in each combination of its variants. */
  looks: ${looks},
  /** Icons, and the same in each of their styles. */
  drawings: ${drawings},
  drawnIcons: ${drawings * iconStyles.length},
  /** CSS variables that an app may set. */
  variables: ${variables},
  /** Ready values for them: the colours of each theme, by day and by night, and each named shadow. */
  styles: ${styles},
  /** Fonts that go together. \`kinds.font\` counts them too. */
  pairings: ${pairings},
  /** By sort. What people call a theme is \`theme\`: colours for everything. */
  themes: ${JSON.stringify(themes)},
  kinds: ${JSON.stringify(more.kinds)},
  categories: ${JSON.stringify(more.categories)},
} as const;`;
}
