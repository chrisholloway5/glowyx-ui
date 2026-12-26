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

/** Made ready once for each list, as far as `next`. */
const ready = new WeakMap<readonly NameRow[], { list: NameList; next: number }>();

function readyTo(rows: readonly NameRow[], end: number): NameList {
  const known = ready.get(rows) ?? { list: new NameList(), next: 0 };
  ready.set(rows, known);
  if (known.next < end) {
    const more = rows.slice(known.next, end);
    known.list.add(more.map(([, title, words]) => namesOf(title, words ? words.split(", ") : [])));
    known.next = end;
  }
  return known.list;
}

/** The names of a list, ready to be searched. Its first call takes some milliseconds for a hundred names. */
export const readyList = (rows: readonly NameRow[]): NameList => readyTo(rows, rows.length);

/** So many names take about as long as a frame. */
const STEP = 400;

/**
 * Makes a list of thousands ready in steps, with a `pause` before each, so that keys and scrolling
 * aren't held up. Who searches meanwhile does the rest at once. Ends early when `gone` says so.
 */
export async function readyInSteps(
  rows: readonly NameRow[],
  pause: () => Promise<void>,
  gone: () => boolean = () => false,
): Promise<void> {
  for (let end = STEP; end < rows.length + STEP; end += STEP) {
    await pause();
    if (gone()) return;
    readyTo(rows, Math.min(end, rows.length));
  }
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
