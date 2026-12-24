/** The lists that the docs site reads, apps/docs/src/lists. */
import type { Item, Kind } from "../../apps/docs/src/content/item.ts";
import { categories, kinds } from "../../apps/docs/src/content/kinds.ts";
import { countLooks } from "../../apps/docs/src/content/variants.ts";
import { byPath, type Library, neededFiles } from "../items/library.ts";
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

export interface Counts {
  components: number;
  looks: number;
  kinds: Record<Kind, number>;
  categories: Record<keyof typeof categories, number>;
}

export function countsOf({ items }: Pick<Library, "items">): Counts {
  const count = (fits: (item: Item) => boolean) => items.filter(fits).length;
  const each = <Key extends string>(keys: object, fits: (item: Item, key: string) => boolean) =>
    Object.fromEntries(
      Object.keys(keys).map((key) => [key, count((item) => fits(item, key))]),
    ) as Record<Key, number>;
  return {
    components: count(({ kind }) => ["component", "chart", "effect", "icon"].includes(kind)),
    looks: items.reduce((sum, item) => sum + countLooks(item), 0),
    kinds: each(kinds, (item, kind) => item.kind === kind),
    categories: each(categories, (item, key) => item.kind !== "lib" && item.category === key),
  };
}

export function countsList(library: Library): string {
  const { components, looks, ...more } = countsOf(library);
  const { variables, styles } = themeCounts(library);
  return `/** What the library holds. */
export const counts = {
  /** Components, charts, effects and animated icons. */
  components: ${components},
  /** Each of them in each combination of its variants. */
  looks: ${looks},
  kinds: ${JSON.stringify(more.kinds)},
  categories: ${JSON.stringify(more.categories)},
  /** CSS variables that an app may set. */
  variables: ${variables},
  /** Ready values for them: the colours of each theme, by day and by night, and each named shadow. */
  styles: ${styles},
} as const;`;
}
