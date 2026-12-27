import { findPieces, type NameRow } from "../find-pieces.ts";

/** What people add to an icon's name, and no drawing shows: "home icon", "play button". */
const BESIDE = new Set("icon icons svg glyph symbol button btn".split(" "));

/**
 * The icons that fit, the best first. A word such as "button" finds what has it in its name, Split
 * button for one. Otherwise the other words count: "play button" is Play.
 */
export function findIcons(rows: readonly NameRow[], query: string): readonly NameRow[] {
  const found = findPieces(rows, query);
  const words = query.trim().toLowerCase().split(/\s+/);
  const rest = words.filter((word) => !BESIDE.has(word));
  if (rest.length === 0 || rest.length === words.length) return found;
  const others = findPieces(rows, rest.join(" "));
  const asked = words.join(" ");
  const isName = found.some(([, title, names]) =>
    `${title}, ${names}`.toLowerCase().split(", ").includes(asked),
  );
  return [...new Set(isName ? [...found, ...others] : [...others, ...found])];
}
