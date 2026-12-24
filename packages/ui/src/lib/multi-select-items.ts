/**
 * What stands in the list of a Multi Select, and in which order.
 * Kept free of "use client" so any module can import it.
 */

/** A group of options. What else it has, such as a label, is the app's. */
export interface ItemGroup<Item = unknown> {
  items: readonly Item[];
}

/** A row that is no option of the app's: the one that chooses all, and the one that adds what was typed. */
export class ExtraItem {
  readonly kind: "all" | "create";
  readonly text: string;
  constructor(kind: "all" | "create", text = "") {
    this.kind = kind;
    this.text = text;
  }
}

export const isGroup = (entry: unknown): entry is ItemGroup =>
  Array.isArray((entry as Partial<ItemGroup> | null | undefined)?.items);

/** The extra row an entry of the list is, by itself or as the only item of a group. */
export function extraOf(entry: unknown): ExtraItem | undefined {
  const item = isGroup(entry) ? entry.items[0] : entry;
  return item instanceof ExtraItem ? item : undefined;
}

/** All options, without their groups. */
export const flatItems = (entries: readonly unknown[]): readonly unknown[] =>
  entries.some(isGroup)
    ? entries.flatMap((entry) => (isGroup(entry) ? entry.items : [entry]))
    : entries;

/** The text for an item, found as Base UI finds it. */
export function itemLabel(
  item: unknown,
  itemToStringLabel?: ((item: never) => string) | undefined,
): string {
  if (item == null) return "";
  if (itemToStringLabel) return itemToStringLabel(item as never);
  if (typeof item !== "object") return String(item);
  const { label, value } = item as { label?: unknown; value?: unknown };
  return String(label ?? value);
}

/**
 * The entries that fit, with those that come first in front, each in its group. A group with nothing
 * left in it goes. With `movesGroups`, one that holds such an item comes first itself.
 */
export function arrangeItems(
  entries: readonly unknown[],
  {
    fits = () => true,
    comesFirst = () => false,
    movesGroups = false,
  }: {
    fits?: ((item: unknown) => boolean) | undefined;
    comesFirst?: ((item: unknown) => boolean) | undefined;
    movesGroups?: boolean | undefined;
  },
): readonly unknown[] {
  const arrange = (items: readonly unknown[]) => {
    const first: unknown[] = [];
    const rest: unknown[] = [];
    for (const item of items) if (fits(item)) (comesFirst(item) ? first : rest).push(item);
    return { items: [...first, ...rest], leads: first.length > 0 };
  };
  if (!entries.some(isGroup)) return arrange(entries).items;
  const groups = (entries as readonly ItemGroup[])
    .map((group) => ({ group, ...arrange(group.items) }))
    .filter(({ items }) => items.length > 0);
  if (movesGroups) groups.sort((a, b) => Number(b.leads) - Number(a.leads));
  return groups.map(({ group, items }) => ({ ...group, items }));
}
