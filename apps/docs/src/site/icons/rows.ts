import { iconTitle } from "../../content/icon-word.ts";
import { findPieces, type NameRow } from "../find-pieces.ts";

/** 1: it points in reading direction, and turns round where text runs from right to left. */
export type IconName = readonly [id: string, title: string, mirror?: 1];
/** Every drawn icon by category, each category by title. */
export type IconList = readonly (readonly [category: string, icons: readonly IconName[]])[];

export type Tags = Readonly<Record<string, readonly string[]>>;

/** An icon, and the category whose files have its shapes. */
export interface IconEntry {
  icon: IconName;
  category: string;
}

export const entriesOf = (list: IconList): readonly IconEntry[] =>
  list.flatMap(([category, icons]) => icons.map((icon) => ({ icon, category })));

/** An icon as `findPieces` takes it. "file-check" finds "File with tick", and "weather" all of its category. */
export const iconRow = (
  [id, title]: IconName,
  category: string,
  tags: readonly string[] = [],
): NameRow => [id, title, [id.replaceAll("-", " "), ...tags, category].join(", "), category, ""];

/** A list with its tags is made into rows once: the site's search and the page of icons share them. */
const made = new WeakMap<Tags, { list: IconList; rows: readonly NameRow[] }>();

/**
 * Every icon as `findPieces` takes it, with the title of its category beside it. Of icons that fit
 * equally well the plain thing comes first: Trash before File with minus.
 */
export function iconRows(list: IconList, tags?: Tags): readonly NameRow[] {
  const known = tags && made.get(tags);
  if (known?.list === list) return known.rows;
  const rows = entriesOf(list)
    .map((one) => ({ ...one, parts: one.icon[0].split("-").length }))
    .sort((a, b) => a.parts - b.parts)
    .map(({ icon, category }) => iconRow(icon, iconTitle(category), tags?.[icon[0]]));
  if (tags) made.set(tags, { list, rows });
  return rows;
}

const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/** How many letters to change, leave out, add or swap to make one word of the other. */
export function lettersBetween(a: string, b: string): number {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, at) => at);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      let least = Math.min(
        (last[j] as number) + 1,
        (row[j - 1] as number) + 1,
        (last[j - 1] as number) + same,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        least = Math.min(least, (before[j - 2] as number) + 1);
      row.push(least);
    }
    before = last;
    last = row;
  }
  return last[b.length] as number;
}

/** The word that some icon has and that is nearest to `word`, unless none is near. */
function nearest(word: string, known: Iterable<string>): string | undefined {
  // "calender" is one letter away, "calculater" too. In a word of three letters, two are another word.
  const most = word.length < 4 ? 1 : word.length < 8 ? 2 : 3;
  let best: { word: string; far: number } | undefined;
  for (const other of known) {
    if (Math.abs(other.length - word.length) > most) continue;
    // People get the first letter right, mostly.
    const far = lettersBetween(word, other) + (other[0] === word[0] ? 0 : 0.5);
    if (far <= most && far < (best?.far ?? Number.POSITIVE_INFINITY)) best = { word: other, far };
  }
  return best?.word;
}

/** The words of a list, gathered once: among ten thousand icons that takes a moment. */
const known = new WeakMap<readonly NameRow[], ReadonlySet<string>>();

function wordsIn(rows: readonly NameRow[]): ReadonlySet<string> {
  const words =
    known.get(rows) ?? new Set(rows.flatMap(([, title, others]) => wordsOf(`${title} ${others}`)));
  known.set(rows, words);
  return words;
}

/**
 * What to try when nothing fits: the same words with each unknown one put right, or else its words
 * one by one. Each of them finds something.
 */
export function suggestions(rows: readonly NameRow[], query: string): readonly string[] {
  const asked = wordsOf(query);
  const finds = (text: string) => findPieces(rows, text).length > 0;
  const words = wordsIn(rows);
  const good = asked.flatMap((word) => {
    // The search itself forgives a slip, but not one among several words.
    if ([...words].some((other) => other.startsWith(word))) return [word];
    return nearest(word, words) ?? [];
  });
  const together = good.join(" ");
  if (together && finds(together)) return [together];
  return [...new Set(good)].slice(0, 3);
}
