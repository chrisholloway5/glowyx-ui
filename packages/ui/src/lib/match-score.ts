import { cn } from "cn";
import { createElement, forwardRef, type HTMLAttributes, type ReactNode } from "react";

/** Which letters of the text matched: from `start` up to, but not with, `end`, as `slice` takes them. */
export type MatchRange = readonly [start: number, end: number];

export interface Match {
  /** The higher, the better. Only good for comparing: what the numbers are may change. */
  score: number;
  /** In order and apart from each other. Empty when only a keyword matched. */
  ranges: readonly MatchRange[];
}

/** A text as it is compared, and where in the original each of its letters came from. */
interface Folded {
  text: string;
  from: number[];
  to: number[];
}

/** Letters that people type without their stroke or in two letters, and that Unicode doesn't take apart. */
const plainLetters: Record<string, string> = {
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ø: "o",
  đ: "d",
  ł: "l",
  ı: "i",
};

/** Accents, and the vowel marks of Arabic, which are mostly left out in typing. */
const marks = /[\u0300-\u036f\u064b-\u065f\u0670]/g;

/** Lower case without accents. One letter can become two, or none, so each keeps its place. */
function fold(original: string): Folded {
  const folded: Folded = { text: "", from: [], to: [] };
  let at = 0;
  for (const letter of original) {
    const end = at + letter.length;
    // The letters of English have nothing to take off, and a long list has many thousands of them.
    const isPlain = letter < "\u0080";
    const lower = isPlain
      ? letter.toLowerCase()
      : letter.normalize("NFD").toLowerCase().replace(marks, "").normalize("NFC");
    const plain = isPlain ? lower : (plainLetters[lower] ?? lower);
    // An accent that is written after its letter belongs to it.
    if (!plain && folded.to.length > 0) folded.to[folded.to.length - 1] = end;
    for (let i = 0; i < plain.length; i += 1) {
      folded.from.push(at);
      folded.to.push(end);
    }
    folded.text += plain;
    at = end;
  }
  return folded;
}

/** A letter, a digit, or a sign that belongs to the letter before it, such as a vowel in Hindi. */
const isLetter = (letter: string | undefined) =>
  letter !== undefined && /[\p{L}\p{N}\p{M}]/u.test(letter);

const startsWord = (text: string, at: number) => isLetter(text[at]) && !isLetter(text[at - 1]);

/** What was found: how good it is, and the places of its letters in the folded text. */
interface Found {
  score: number;
  places: number[];
}

const run = (start: number, length: number) => Array.from({ length }, (_, i) => start + i);

/** The words as they were typed, in one piece. */
function findWhole(text: string, query: string): Found | null {
  const first = text.indexOf(query);
  if (first < 0) return null;
  if (first === 0) return { score: text === query ? 1000 : 900, places: run(0, query.length) };
  for (let at = first; at > 0; at = text.indexOf(query, at + 1)) {
    if (startsWord(text, at)) return { score: 800, places: run(at, query.length) };
  }
  return { score: 700, places: run(first, query.length) };
}

/** The first letters of words that follow each other: "gs" in "General settings". */
function findInitials(text: string, query: string): Found | null {
  if (query.length < 2) return null;
  const starts = run(0, text.length).filter((at) => startsWord(text, at));
  const first = starts
    .map((at) => text[at])
    .join("")
    .indexOf(query);
  return first < 0 ? null : { score: 750, places: starts.slice(first, first + query.length) };
}

/**
 * The letters in their order with others between them: "stngs" in "Settings". The first one has to
 * start a word, and there have to be three, or nearly everything would match. The closer, the better.
 */
function findScattered(text: string, query: string): Found | null {
  if (query.length < 3) return null;
  let best: number[] | null = null;
  const gaps = (places: number[]) => (places.at(-1) ?? 0) - (places[0] ?? 0) + 1 - places.length;
  for (let start = 0; start < text.length; start += 1) {
    if (text[start] !== query[0] || !startsWord(text, start)) continue;
    const places = [start];
    while (places.length < query.length) {
      const next = text.indexOf(query[places.length] as string, (places.at(-1) as number) + 1);
      if (next < 0) break;
      places.push(next);
    }
    // What isn't found from here isn't found from further on either.
    if (places.length < query.length) break;
    if (!best || gaps(places) < gaps(best)) best = places;
  }
  return best && { score: 500 - Math.min(gaps(best), 100), places: best };
}

/** What a match in a keyword is worth less than the same one in the name. */
const keywordCost = 150;

function findQuery(text: string, query: string, keywords: readonly string[]): Found | null {
  const letters = query.replaceAll(" ", "");
  const whole = findWhole(text, query);
  const initials = findInitials(text, letters);
  // "gs" means General settings, not the end of "settings".
  if (whole && !(initials && initials.score > whole.score)) return whole;
  if (initials) return initials;
  // Each word somewhere, in any order, in the name or in a keyword.
  const others = keywords.map((keyword) => fold(keyword).text);
  const words = query.split(" ").map((word) => {
    const inKeywords = [query, word].flatMap((part) =>
      others.flatMap((other) => findWhole(other, part)?.score ?? []),
    );
    const inName = findWhole(text, word);
    if (inName) return inName;
    return inKeywords.length > 0
      ? { score: Math.max(...inKeywords) - keywordCost, places: [] }
      : null;
  });
  const found = words.filter((word) => word !== null);
  if (found.length === words.length) {
    const sum = found.reduce((total, { score }) => total + score, 0);
    // A little under the same words in the order they were typed.
    const apart = words.length > 1 ? 50 : 0;
    return { score: sum / found.length - apart, places: found.flatMap(({ places }) => places) };
  }
  return findScattered(text, letters);
}

/** What somebody typed, ready to compare. */
const foldQuery = (query: string) => fold(query).text.trim().replace(/\s+/g, " ");

function score(text: string, query: string, keywords: readonly string[]): Match | null {
  if (!query) return { score: 0, ranges: [] };
  const folded = fold(text);
  const found = findQuery(folded.text, query, keywords);
  if (!found) return null;
  const ranges: [number, number][] = [];
  for (const place of [...new Set(found.places)].sort((a, b) => a - b)) {
    const [from, to] = [folded.from[place] as number, folded.to[place] as number];
    const last = ranges.at(-1);
    if (last && from <= last[1]) last[1] = Math.max(last[1], to);
    else ranges.push([from, to]);
  }
  return { score: found.score, ranges };
}

/**
 * How well a text fits what somebody typed, and which of its letters matched. `null` when it doesn't.
 * From best to worst: the whole text, its start, the start of a word, the first letters of words,
 * inside a word, and three letters or more in their order. Case and accents make no difference, and
 * words may come in any order. `keywords` are other names for the same thing: they count a little
 * less, and no letters are marked for them.
 */
export function matchScore(
  text: string,
  query: string,
  keywords: readonly string[] = [],
): Match | null {
  return score(text, foldQuery(query), keywords);
}

export interface RankOptions<Item> {
  /** The name of an item, as it is shown. Left out for items that are texts. */
  itemToStringLabel?: ((item: Item) => string) | undefined;
  /** Other names for an item, that are not shown. */
  itemToKeywords?: ((item: Item) => readonly string[]) | undefined;
  /** The most items to return, over all groups. */
  limit?: number | undefined;
}

/**
 * The groups that have matches, the one with the best match first, and in each the best item first.
 * Equal ones keep the order they came in, so the same query always gives the same list. Without a
 * query it is the list as it came, up to `limit`. For items without groups pass one: `[{ items }]`.
 */
export function rankItems<Group extends { readonly items: readonly unknown[] }>(
  groups: readonly Group[],
  query: string,
  {
    itemToStringLabel = String,
    itemToKeywords,
    limit = Number.POSITIVE_INFINITY,
  }: RankOptions<Group["items"][number]> = {},
): Group[] {
  const typed = foldQuery(query);
  if (!typed && limit === Number.POSITIVE_INFINITY) return [...groups];
  const ranked = groups
    .flatMap((group) => group.items.map((item) => ({ group, item })))
    .flatMap((entry) => {
      const match = typed
        ? score(itemToStringLabel(entry.item), typed, itemToKeywords?.(entry.item) ?? [])
        : { score: 0 };
      return match ? [{ ...entry, score: match.score }] : [];
    })
    // Stable, so equal ones stay as they were.
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(0, limit));
  const found = new Map<Group, unknown[]>();
  for (const { group, item } of ranked) {
    const items = found.get(group);
    if (items) items.push(item);
    else found.set(group, [item]);
  }
  return Array.from(found, ([group, items]) => ({ ...group, items }));
}

export interface MatchTextProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  text: string;
  /** The `ranges` that `matchScore` returned for the text. Without any, it is only the text. */
  ranges?: readonly MatchRange[] | undefined;
}

/** A text with the letters that matched marked in it. Kept free of "use client". */
export const MatchText = forwardRef<HTMLSpanElement, MatchTextProps>(function MatchText(
  { text, ranges = [], className, ...props },
  ref,
) {
  const pieces: ReactNode[] = [];
  let at = 0;
  for (const [start, end] of ranges) {
    pieces.push(
      text.slice(at, start),
      createElement(
        "mark",
        {
          key: start,
          "data-slot": "match-text-mark",
          className: "rounded-[2px] bg-primary/15 text-inherit",
        },
        text.slice(start, end),
      ),
    );
    at = end;
  }
  pieces.push(text.slice(at));
  // One element, or a row that lays out its children with flex would pull the pieces apart.
  return createElement(
    "span",
    { ref, "data-slot": "match-text", className: cn(className) || undefined, ...props },
    ...pieces.filter((piece) => piece !== ""),
  );
});
