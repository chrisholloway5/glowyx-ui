"use client";

import { useDeferredValue, useMemo } from "react";
import { type MatchRange, matchScore } from "../lib/match-score.js";
import { useControllableState } from "./use-controllable-state.js";

export interface SearchHit<T> {
  item: T;
  /** Its place in the list that was given. */
  index: number;
  /** The letters of its first text that fit, for the `ranges` of MatchText. */
  marks: readonly MatchRange[];
}

export interface UseSearchListOptions<T> {
  /**
   * The text of an item to look in, or several, the one that is shown first. Asked once for each item
   * while `items` is the same list, so it goes by the item alone.
   */
  text: (item: T) => string | readonly string[];
  /** The most hits. Default `50`. */
  limit?: number | undefined;
  /** What is looked for, when you hold it. */
  search?: string | undefined;
  /** Called with what is looked for when `setSearch` changes it. */
  onSearchChange?: ((search: string) => void) | undefined;
}

export interface UseSearchListReturn<T> {
  /** What fits, the best first. All items in their order while nothing is looked for. */
  hits: readonly SearchHit<T>[];
  /** What is looked for, for the `value` of a field. */
  search: string;
  setSearch: (search: string) => void;
}

/** Small letters without accents, word by word. */
const wordsOf = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/** Whether two words differ by a letter at most: one more, one less, another, or two neighbours swapped. */
function isNear(a: string, b: string): boolean {
  let at = 0;
  while (at < a.length && a[at] === b[at]) at += 1;
  const [restA, restB] = [a.slice(at), b.slice(at)];
  return (
    restA.slice(1) === restB.slice(1) ||
    restA.slice(1) === restB ||
    restA === restB.slice(1) ||
    (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}

/** Whether a word is, or begins with, what was typed, with one slip from four letters on, but none in a number. */
const begins = (word: string, typed: string) =>
  typed.length < 4 || /\p{N}/u.test(typed)
    ? word.startsWith(typed)
    : [-1, 0, 1].some((more) => isNear(typed, word.slice(0, typed.length + more)));

/**
 * Finds items in a list while somebody types. Capitals, accents and the order of the words don't
 * count, the best hits come first, and those with a slip of the pen last.
 *
 * It is quick enough for some thousand items. The field shows each letter first, and the hits follow.
 */
export function useSearchList<T>(
  items: readonly T[],
  { text, limit = 50, search: given, onSearchChange }: UseSearchListOptions<T>,
): UseSearchListReturn<T> {
  const [search, setSearch] = useControllableState({
    value: given,
    defaultValue: "",
    onValueChange: onSearchChange,
    name: "search",
  });
  const typed = useDeferredValue(search).trim();

  // biome-ignore lint/correctness/useExhaustiveDependencies: `text` is mostly written in the render, and asking it anew for each letter would take the time that this saves.
  const entries = useMemo(
    () =>
      items.map((item, index) => {
        const texts = [text(item)].flat() as string[];
        return { item, index, texts, words: texts.flatMap(wordsOf) };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the texts are read once for each list
    [items],
  );

  const hits = useMemo(() => {
    const most = Math.max(0, limit);
    if (!typed)
      return entries.slice(0, most).map(({ item, index }) => ({ item, index, marks: [] }));
    const wanted = wordsOf(typed);
    return entries
      .flatMap(({ item, index, texts: [first = "", ...others], words }) => {
        const match = matchScore(first, typed, others);
        if (match) return [{ item, index, marks: match.ranges, score: match.score }];
        const isSlip =
          wanted.length > 0 && wanted.every((one) => words.some((word) => begins(word, one)));
        return isSlip ? [{ item, index, marks: [], score: Number.NEGATIVE_INFINITY }] : [];
      })
      .sort((a, b) => (a.score === b.score ? 0 : b.score - a.score))
      .slice(0, most)
      .map(({ item, index, marks }) => ({ item, index, marks }));
  }, [entries, typed, limit]);

  return { hits, search, setSearch };
}
