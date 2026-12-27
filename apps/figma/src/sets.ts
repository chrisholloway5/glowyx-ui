/** Makes a component set for each component of the library, or brings the one of an earlier run up to date. */
import type { ComponentNode, ComponentSetNode, Figma, SceneNode } from "./api.ts";
import type { Pen } from "./draw.ts";
import type { Made, Place } from "./ground.ts";
import type { KitSet, KitVariant } from "./kit.ts";
import { byMark, mark, printOf, setPrint } from "./marks.ts";
import { type Light, paintOf, type Supply } from "./paint.ts";

const GAP = 24;
const PAD = 32;
/** The most variants beside one another. */
const WIDE = 12;

/** A comma parts two properties and an equals sign a property from its value, so neither may be in one. */
const clean = (text: string) => text.replace(/\s*[,=]\s*/g, " ").trim() || "none";

/** What Figma reads the properties from: "variant=outline, size=sm". */
export const nameOf = (values: KitVariant["values"]): string =>
  Object.entries(values)
    .map(([axis, value]) => `${clean(axis)}=${clean(value)}`)
    .join(", ");

const isSet = (made: Made | undefined): made is ComponentSetNode => made?.type === "COMPONENT_SET";

/** How many variants go into a row: whole runs of the last properties, so that a column is one thing. */
export function columnsOf(variants: readonly KitVariant[]): number {
  const axes = Object.keys(variants[0]?.values ?? {}).reverse();
  let columns = 1;
  for (const axis of axes) {
    const count = new Set(variants.map(({ values }) => values[axis])).size;
    if (columns * count > WIDE) break;
    columns *= count;
  }
  // A single long property is broken into rows.
  return columns === 1
    ? Math.min(WIDE, Math.max(1, Math.ceil(Math.sqrt(variants.length))))
    : columns;
}

/** Puts variants in rows and columns. The first is at the top left: that one Figma takes for the default. */
function arrange(nodes: readonly SceneNode[], columns: number): [number, number] {
  const wide: number[] = [];
  const high: number[] = [];
  const sizes = nodes.map(({ width, height }) => ({ width, height }));
  for (const [at, { width, height }] of sizes.entries()) {
    const [column, row] = [at % columns, Math.floor(at / columns)];
    wide[column] = Math.max(wide[column] ?? 0, width);
    high[row] = Math.max(high[row] ?? 0, height);
  }
  const before = (list: readonly number[], end: number) =>
    list.slice(0, end).reduce((sum, each) => sum + Math.ceil(each) + GAP, PAD);
  for (const [at, node] of nodes.entries()) {
    node.x = before(wide, at % columns);
    node.y = before(high, Math.floor(at / columns));
  }
  return [before(wide, wide.length) - GAP + PAD, before(high, high.length) - GAP + PAD];
}

/** The components of an earlier run, by the values they stand for. */
function match(wanted: readonly KitVariant[], old: readonly ComponentNode[]) {
  const free = byMark(old);
  const found = new Map<KitVariant, ComponentNode>();
  const take = (variant: KitVariant, key: string) => {
    const node = free.get(key);
    if (!node) return;
    found.set(variant, node);
    free.delete(key);
  };
  for (const variant of wanted) take(variant, `variant:${nameOf(variant.values)}`);
  // A component got one more property: what was there before is the first of its values.
  const [first] = wanted;
  for (const variant of wanted) {
    if (found.has(variant) || !first) continue;
    const values = Object.entries(variant.values);
    for (const [axis, value] of values) {
      if (found.has(variant) || value !== first.values[axis]) continue;
      const without = Object.fromEntries(values.filter(([name]) => name !== axis));
      take(variant, `variant:${nameOf(without)}`);
    }
  }
  return { found, gone: [...free.values()] };
}

export interface SetTask {
  figma: Figma;
  supply: Supply;
  kit: KitSet;
  light: Light;
  place: Place;
  /** What an earlier run made of it. */
  before: Made | undefined;
  pen: Pen;
}

/** Counts what was drawn and what could stay as it was. */
export interface Drawn {
  node: Made;
  drawn: number;
  kept: number;
}

export async function makeSet({
  figma,
  supply,
  kit,
  light,
  place,
  before,
  pen,
}: SetTask): Promise<Drawn> {
  const dark = light === "dark";
  const own = before ? [before as ComponentNode] : [];
  const old = isSet(before) ? (before.children as readonly ComponentNode[]) : own;
  // One that was alone and is in a set now stays the first of the set.
  if (before && !isSet(before)) mark(before, `variant:${nameOf(kit.variants[0]?.values ?? {})}`);
  const { found, gone } = match(kit.variants, old);
  let drawn = 0;
  const nodes: ComponentNode[] = [];
  const fresh: ComponentNode[] = [];
  try {
    for (const variant of kit.variants) {
      const known = found.get(variant);
      const node = known ?? figma.createComponent();
      if (!known) {
        fresh.push(node);
        // Figma puts it on the page that is open, and makes a set only of what is on the set's own page.
        place.appendChild(node);
      }
      const print = `${variant.print}/${light}`;
      if (!known || printOf(known) !== print) {
        await pen.draw(node, variant.node);
        setPrint(node, print);
        drawn += 1;
      }
      node.name = nameOf(variant.values) || kit.name;
      mark(node, `variant:${nameOf(variant.values)}`);
      nodes.push(node);
    }
  } catch (error) {
    // Half a set would lie about, and the next run would make another beside it.
    for (const node of fresh) node.remove();
    throw error;
  }

  const name = dark ? `${kit.name}, dark` : kit.name;
  const key = `set:${kit.id}${dark ? "/dark" : ""}`;
  const single = nodes.length === 1 && Object.keys(kit.variants[0]?.values ?? {}).length === 0;
  let made: Made;
  if (single && !isSet(before)) {
    made = nodes[0] as ComponentNode;
    if (made.parent?.id !== place.id) place.appendChild(made);
  } else {
    // One that was alone may have been moved to another page.
    if (!isSet(before))
      for (const node of nodes) if (node.parent?.id !== place.id) place.appendChild(node);
    const set = isSet(before) ? before : figma.combineAsVariants(nodes, place);
    mark(set, key);
    if (set.parent?.id !== place.id) place.appendChild(set);
    const order = set.children.map(({ id }) => id);
    if (nodes.some(({ id }, at) => order[at] !== id))
      for (const [at, node] of nodes.entries()) set.insertChild(at, node);
    for (const node of gone) node.remove();
    if (single && nodes[0]) nodes[0].name = "example=default";
    const [width, height] = arrange(nodes, columnsOf(kit.variants));
    set.resizeWithoutConstraints(width, height);
    const ground = { kind: "solid", color: dark ? NIGHT : DAY, variable: "background" } as const;
    // One of an earlier run would keep the colour of then.
    set.fills = [];
    set.fills = [paintOf(supply, ground, light)];
    set.strokes = [];
    set.clipsContent = false;
    made = set;
  }
  makeTexts(made, kit, pen);
  made.name = name;
  made.description = kit.description;
  made.documentationLinks = [{ uri: kit.link }];
  mark(made, key);
  return { node: made, drawn, kept: kit.variants.length - drawn };
}

const DAY = [1, 1, 1, 1] as const;
const NIGHT = [0, 0, 0, 1] as const;

/** Makes a property for each of the words that a designer may change, and ties the texts to it. */
function makeTexts(set: Made, kit: KitSet, pen: Pen): void {
  const known = Object.entries(set.componentPropertyDefinitions).filter(
    ([, { type }]) => type === "TEXT",
  );
  const plain = (full: string) => full.replace(/#[^#]*$/, "");
  for (const [full] of known) if (!(plain(full) in kit.texts)) set.deleteComponentProperty(full);
  for (const [name, words] of Object.entries(kit.texts)) {
    const there = known.find(([full]) => plain(full) === name);
    const full = there?.[0] ?? set.addComponentProperty(name, "TEXT", words);
    if (there && there[1].defaultValue !== words)
      set.editComponentProperty(full, { defaultValue: words });
    for (const text of pen.texts.get(name) ?? [])
      text.componentPropertyReferences = { characters: full };
  }
  pen.texts.clear();
}
