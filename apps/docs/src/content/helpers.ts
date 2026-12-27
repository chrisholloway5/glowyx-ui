import type { Item, LibItem } from "./item.ts";

/** The functions and values that people import from a file of shared code. The rest of its names are types and parts. */
export const functionsOf = ({ exports }: LibItem): readonly string[] =>
  (exports ?? []).filter((name) => /^[a-z]/.test(name));

/** Shared code that is of use by itself, so that the page of helper functions tells of it. */
export const isHelper = (item: Item): item is LibItem =>
  item.kind === "lib" && !item.packageOnly && functionsOf(item).length > 0;
