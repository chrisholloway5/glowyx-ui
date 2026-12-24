/** A piece as every gallery and the search know it. */
export type NameRow = readonly [
  id: string,
  title: string,
  /** What else people call it, each name after ", ". */
  words: string,
  /** What stands beside its name in a list: "Forms and inputs". */
  tag: string,
  /** "p": it has a picture. "n": npm doesn't have it yet. */
  flags: string,
];

/** Lower case, without accents, and "colour" as "color", in words. */
const wordsOf = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("colour", "color")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/** How well a piece fits, from 0 for its very name to 4. `undefined` when it doesn't. */
function rankOf([, title, names]: NameRow, wanted: readonly string[]): number | undefined {
  const asked = wanted.join("");
  const own = wordsOf(title);
  // Names people write as one word or as two: "checkbox", "check box".
  const others = names.split(", ").map(wordsOf);
  const joined = others.map((words) => words.join(""));
  const starts = (words: readonly string[]) =>
    wanted.every((part) => words.some((word) => word.startsWith(part)));
  if (own.join("") === asked) return 0;
  if (own.join("").startsWith(asked) || joined.includes(asked)) return 1;
  if (starts(own)) return 2;
  if (joined.some((name) => name.startsWith(asked))) return 3;
  if (starts([...own, own.join(""), ...others.flat(), ...joined])) return 4;
}

/**
 * The pieces that every word of `query` fits, the best first: each starts a word of the title or of
 * another name for the piece. "date pick" finds Date Picker. Without a word it gives them all as they are.
 */
export function findPieces(rows: readonly NameRow[], query: string): readonly NameRow[] {
  const wanted = wordsOf(query);
  if (wanted.length === 0) return rows;
  return rows
    .flatMap((row) => {
      const rank = rankOf(row, wanted);
      return rank === undefined ? [] : [{ row, rank }];
    })
    .sort((a, b) => a.rank - b.rank)
    .map(({ row }) => row);
}
