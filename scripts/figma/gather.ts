/** Puts the kit together from what was read of each piece. */
import type { DrawnItem, Item } from "../../apps/docs/src/content/item.ts";
import { categories, inOrder } from "../../apps/docs/src/content/kinds.ts";
import type {
  Kit,
  KitNode,
  KitPart,
  KitSet,
  KitVariable,
  KitVariant,
} from "../../apps/figma/src/kit.ts";
import type { Source } from "../../apps/figma/src/make.ts";
import { printFor } from "../../apps/figma/src/print.ts";
import { kitFonts } from "./fonts.ts";
import { withoutHidden } from "./hidden.ts";
import type { IconCategory } from "./icons.ts";
import type { ReadSet } from "./piece.ts";
import { withNames } from "./properties.ts";
import { thinned } from "./recipes.ts";
import { withRoom } from "./room.ts";
import type { Kept, KeptVariables } from "./store.ts";

/**
 * The most layers of one set. Figma names no number, but a file has to do with 2 GB of memory, and every
 * layer takes some.
 */
export const LAYERS = 600;
/** The same on Figma's free plan, where each set is there twice, by day and by night. */
export const FEW = 150;

/** How many layers Figma gets for it. */
export const layersOf = (node: KitNode): number =>
  node.kind === "frame" ? node.children.reduce((sum, child) => sum + layersOf(child), 1) : 1;

/** The names of the variables that anything in something is tied to. */
function* namesIn(what: unknown): Generator<string> {
  if (typeof what !== "object" || what === null) return;
  for (const [key, part] of Object.entries(what)) {
    if (key === "bound") yield* Object.values(part as Record<string, string>);
    else if (typeof part === "string" && /variable$/i.test(key)) yield part;
    else yield* namesIn(part);
  }
}

/** How many times the most a set may have in which each value is only once. A larger one loses variants. */
const BEYOND = 4;

/** What there is room for of a set, and what its description says then. */
function thin({ about, alone, variants }: ReadSet, most: number) {
  const layers = new Map(variants.map(({ values, node }) => [values, layersOf(node)]));
  const weigh = (values: ReadSet["variants"][number]["values"]) => layers.get(values) ?? 0;
  const { kept, alone: more } = thinned([...layers.keys()], variants[0]?.values ?? {}, most, weigh);
  const [purpose = "", ...rest] = about;
  const said = (words?: string) => [purpose, ...(words ? [words] : []), ...rest].join("\n\n");
  let sum = 0;
  const light = variants.flatMap(({ values }, at) => {
    if (!kept.has(values)) return [];
    sum += weigh(values);
    return at === 0 || sum <= most * BEYOND ? [values] : [];
  });
  if (light.length < kept.size)
    return {
      kept: new Set(light),
      description: said("Only some of its variants are here, for they have very many layers."),
    };
  const single = [...new Set([...alone, ...more])].join(" and ");
  return {
    kept,
    description: said(
      single ? `Each value of ${single} is here once, and not with all the others.` : undefined,
    ),
  };
}

/** A variant without what nobody sees of it, and with room for longer words. */
function trimmed(variant: KitVariant): KitVariant {
  const node = withRoom(withoutHidden(variant.node));
  return { ...variant, node, print: printFor(JSON.stringify(node)) };
}

/** The names of the properties that any text in a layer has its words from. */
const propertiesOf = (node: KitNode): string[] =>
  node.kind === "frame"
    ? node.children.flatMap(propertiesOf)
    : node.kind === "text" && node.property
      ? [node.property]
      : [];

/** The set with as many of its variants as there is room for, with those marked that a free plan has none for. */
function fitted(read: ReadSet, piece: string, most: number, few: number): KitSet {
  const named = withNames(read, piece);
  const { about: _, alone: __, ...set } = { ...named, variants: named.variants.map(trimmed) };
  const { kept, description } = thin({ ...read, variants: set.variants }, most);
  const variants = set.variants.filter(({ values }) => kept.has(values));
  const less = thin({ ...read, variants }, few);
  const words = new Set(variants.flatMap(({ node }) => propertiesOf(node)));
  return {
    ...set,
    description,
    ...(less.kept.size < variants.length && { brief: less.description }),
    texts: Object.fromEntries(Object.entries(set.texts).filter(([name]) => words.has(name))),
    variants: variants.map((variant) =>
      less.kept.has(variant.values) ? variant : { ...variant, spare: true },
    ),
  };
}

export interface Gathered {
  kit: Kit;
  /** What isn't in it, with the reason. */
  left: Record<string, string>;
}

export interface Ingredients {
  /** The pieces that the kit is to have. */
  items: readonly (DrawnItem & Item)[];
  version: string;
  variables: KeptVariables;
  icons: readonly IconCategory[];
  kept(id: string): Kept | undefined;
  /** The most layers of one set, and the most on a free plan. */
  layers?: number;
  few?: number;
}

export function gather({
  items,
  version,
  variables,
  icons,
  kept,
  layers = LAYERS,
  few = FEW,
}: Ingredients): Gathered {
  const parts: Record<string, KitPart> = {};
  const left: Record<string, string> = {};
  const known = new Set(variables.variables.map(({ name }) => name));
  const made = new Map<string, KitVariable>();
  const used = new Set(variables.made.map(({ name }) => name));
  for (const one of variables.made) made.set(one.name, one);
  const ordered = [...items].sort(inOrder);
  for (const { id } of ordered) {
    const piece = kept(id);
    if (!piece?.component || piece.left) {
      left[id] = piece?.left ?? "it could not be read";
      continue;
    }
    Object.assign(left, piece.without);
    const sets = piece.component.sets.map((set) => fitted(set, id, layers, few));
    parts[id] = { component: { ...piece.component, sets }, pictures: piece.pictures };
    // Their names say what they are, so two pieces that need the same colour mean the same.
    for (const variable of piece.made) made.set(variable.name, variable);
    for (const name of namesIn(sets)) {
      if (made.has(name)) used.add(name);
      else if (!known.has(name)) throw new Error(`${id} has the variable "${name}" of no kit`);
    }
  }
  // A variant that there is no room for may have had a colour of its own.
  const mixed = [...made.values()]
    .filter(({ name }) => used.has(name))
    .sort((a, b) => (a.path < b.path ? -1 : 1));
  return {
    left,
    kit: {
      version,
      fonts: kitFonts,
      variables: [...variables.variables, ...mixed],
      textStyles: variables.textStyles,
      effectStyles: variables.effectStyles,
      categories: Object.entries(categories).flatMap(([id, title]) => {
        const components = ordered
          .filter((item) => item.category === id && item.id in parts)
          .map((item) => item.id);
        return components.length > 0 ? [{ id, title, components }] : [];
      }),
      icons: icons.map(({ id, title, icons }) => ({ id, title, count: icons.length })),
      parts,
      iconSets: Object.fromEntries(icons.map(({ id, icons }) => [id, icons])),
    },
  };
}

/** The kit as the plugin gets it, from memory and not from its window. */
export const sourceOf = ({ parts, iconSets, ...head }: Kit): Source => ({
  head,
  component: async (id) => {
    const part = parts[id];
    if (!part) throw new Error(`"${id}" isn't in the kit`);
    return part;
  },
  icons: async (category) => iconSets[category] ?? [],
});
