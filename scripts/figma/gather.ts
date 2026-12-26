/** Puts the kit together from what was read of each piece. */
import type { DrawnItem, Item } from "../../apps/docs/src/content/item.ts";
import { categories, inOrder } from "../../apps/docs/src/content/kinds.ts";
import type { Kit, KitPart, KitVariable } from "../../apps/figma/src/kit.ts";
import type { Source } from "../../apps/figma/src/make.ts";
import { kitFonts } from "./fonts.ts";
import type { IconCategory } from "./icons.ts";
import type { Kept, KeptVariables } from "./store.ts";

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
}

export function gather({ items, version, variables, icons, kept }: Ingredients): Gathered {
  const parts: Record<string, KitPart> = {};
  const left: Record<string, string> = {};
  const made = new Map<string, KitVariable>(variables.made.map((one) => [one.name, one]));
  const ordered = [...items].sort(inOrder);
  for (const { id } of ordered) {
    const piece = kept(id);
    if (!piece?.component || piece.left) {
      left[id] = piece?.left ?? "it could not be read";
      continue;
    }
    Object.assign(left, piece.without);
    parts[id] = { component: piece.component, pictures: piece.pictures };
    // Their names say what they are, so two pieces that need the same colour mean the same.
    for (const variable of piece.made) made.set(variable.name, variable);
  }
  const mixed = [...made.values()].sort((a, b) => (a.path < b.path ? -1 : 1));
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
