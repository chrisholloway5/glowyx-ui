import { rankItems } from "glowyx-ui";
import type { DepartmentId } from "../content/shop";
import type { Priced } from "./prices";

/** One article as the search knows it: enough to find it and to show it in a list. */
export interface Entry extends Priced {
  slug: string;
  name: string;
  department: DepartmentId;
  picture: string;
  /** Whether its kinds differ in price, and `price` is the lowest of them. */
  from: boolean;
  /** Other words for it: its maker, its colours, what it is for. */
  words: readonly string[];
}

/** Words that say nothing about what somebody looks for. */
const small = new Set(["a", "an", "and", "for", "my", "of", "or", "some", "the", "to", "with"]);

/**
 * What fits, the best first. Each word that was typed has to fit something: the name, or one of the other words. So
 * "blue bucket" finds buckets that come in blue, and no blue brooms.
 */
export function findIn(entries: readonly Entry[], query: string): Entry[] {
  const typed = query.split(/[\s,.;:!?]+/u).filter(Boolean);
  const words = typed.filter((word) => !small.has(word.toLocaleLowerCase()));
  if (words.length === 0) return [];
  const by = {
    itemToStringLabel: ({ name }: Entry) => name,
    itemToKeywords: (e: Entry) => e.words,
  };
  const rank = (items: readonly Entry[], text: string): readonly Entry[] =>
    rankItems([{ items }], text, by)[0]?.items ?? [];
  // All words together first, for their order; and then each by itself, for what has them in different places.
  const together = rank(entries, words.join(" "));
  const each = words.reduce<readonly Entry[]>((left, word) => rank(left, word), entries);
  return [...new Set([...together, ...each])];
}
