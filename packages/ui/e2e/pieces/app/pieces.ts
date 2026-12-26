/// <reference types="vite/client" />
import { type ComponentType, createElement, type ReactNode } from "react";
import type { Item, Variants } from "../../../../../apps/docs/src/content/item.ts";
import {
  type Combination,
  combinationName,
  combinations,
} from "../../../../../apps/docs/src/content/variants.ts";

type Loaders<T> = Record<string, () => Promise<T>>;

// Found by their folders, so a new piece needs no line here. Each is loaded when it is shown.
const docs = "../../../../../apps/docs/src";
const examples = import.meta.glob<ComponentType>("../../../../../apps/docs/src/examples/*.tsx", {
  import: "default",
});
const drawings = import.meta.glob<ComponentType<Combination>>(
  ["../../../../../apps/docs/src/variants/*.tsx", "!**/*.test.tsx"],
  { import: "default" },
);
const blocks = import.meta.glob<Record<string, ComponentType>>([
  "../../../../../apps/docs/src/blocks/*/*.tsx",
  "!**/*.test.tsx",
]);
// The pages round those that show little alone.
const stages = import.meta.glob<ComponentType>("../../../../../apps/docs/src/stages/*.tsx", {
  import: "default",
});
const entries = import.meta.glob<Item>("../../../../../apps/docs/src/content/items/*.ts", {
  import: "default",
});
// Deliberately wrong, each in one way: faults.spec.ts proves that the checks see it.
const faults = import.meta.glob<ComponentType>("../faults/*.tsx", { import: "default" });

async function load<T>(from: Loaders<T>, path: string, root = docs): Promise<T> {
  const key = `${root}/${path}`;
  const loader = Object.hasOwn(from, key) ? from[key] : undefined;
  const found = typeof loader === "function" ? await loader() : undefined;
  if (!found) throw new Error(`${path} isn't there, or exports nothing to show`);
  return found;
}

/** "analytics-dashboard" is drawn by AnalyticsDashboard. */
const inCapitals = (id: string) =>
  id.replace(/(?:^|-)([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());

/** Every combination, each in a box that names it, for the reports. */
export function EveryVariant({
  variants,
  Drawing,
}: {
  variants: Variants;
  Drawing: ComponentType<Combination>;
}): ReactNode {
  return combinations(variants).map((combination) => {
    const name = combinationName(combination);
    return createElement(
      "div",
      { key: name, "data-variant": name },
      createElement(Drawing, combination),
    );
  });
}

async function loadVariants(id: string): Promise<ComponentType> {
  const [item, Drawing] = await Promise.all([
    load(entries, `content/items/${id}.ts`),
    load(drawings, `variants/${id}.tsx`),
  ]);
  const variants = "variants" in item ? item.variants : null;
  if (!variants) throw new Error(`content/items/${id}.ts names no variants`);
  return EveryVariant.bind(null, { variants, Drawing });
}

async function loadBlock(id: string): Promise<ComponentType> {
  const stage = `stages/${id}.tsx`;
  if (Object.hasOwn(stages, `${docs}/${stage}`)) return load(stages, stage);
  const module = await load(blocks, `blocks/${id}/${id}.tsx`);
  const Block = module[inCapitals(id)];
  if (!Block) throw new Error(`apps/docs/src/blocks/${id}/${id}.tsx exports no ${inCapitals(id)}`);
  return Block;
}

/** The component that draws a page: `show` is an example's name, "variants" or "block". */
export function loadPiece(id: string, show: string): Promise<ComponentType> {
  if (id === "faults") return load(faults, `${show}.tsx`, "../faults");
  if (show === "block") return loadBlock(id);
  if (show === "variants") return loadVariants(id);
  return load(examples, `examples/${show}.tsx`);
}

/** The room a piece gets, as on the docs site. A block has the page to itself. */
export function frame(show: string, children: ReactNode): ReactNode {
  if (show === "block") return createElement("main", null, children);
  const className = show === "variants" ? "piece-variants" : "piece-example";
  return createElement("main", { className }, children);
}
