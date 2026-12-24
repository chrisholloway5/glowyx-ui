import { askOf, NameList, namesOf } from "./search/fit.ts";

/** A piece as every gallery and the search know it. */
export type NameRow = readonly [
  id: string,
  title: string,
  /** What else people call it, each name after ", ", the most wanted first. */
  words: string,
  /** What stands beside its name in a list: "Forms and inputs". */
  tag: string,
  /** "p": it has a picture. "n": npm doesn't have it yet. "m": it moves by itself. */
  flags: string,
];

/** Made ready once for each list. */
const ready = new WeakMap<readonly NameRow[], NameList>();

/** The names of a list, ready to be searched. Its first call takes some milliseconds. */
export function readyList(rows: readonly NameRow[]): NameList {
  let list = ready.get(rows);
  if (!list) {
    list = new NameList(
      rows.map(([, title, words]) => namesOf(title, words ? words.split(", ") : [])),
    );
    ready.set(rows, list);
  }
  return list;
}

/**
 * The pieces that every word of `query` fits, the best first: each word begins one in the title or in
 * another name for the piece. "date pick" finds Date Picker, and "dailog" Dialog, because nothing is
 * called that. Without a word it gives them all as they are. Search counts with it too, so a gallery
 * that filters with it shows as many as search promised.
 */
export function findPieces(rows: readonly NameRow[], query: string): readonly NameRow[] {
  const ask = askOf(query);
  if (!ask) return rows;
  const list = readyList(rows);
  const fitting = list.score(ask);
  const found = fitting.size > 0 ? fitting : list.scoreWithSlip(ask);
  // Equal ones keep the order of the list.
  return [...found]
    .sort(([a, { score: one }], [b, { score: other }]) => other - one || a - b)
    .map(([at]) => rows[at] as NameRow);
}
