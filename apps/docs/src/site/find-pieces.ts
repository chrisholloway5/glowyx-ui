/** A piece in the list of a page such as Components. */
export interface Entry {
  id: string;
  title: string;
  href: string;
  description: string;
  keywords: readonly string[];
}

export interface EntryGroup {
  id: string;
  title: string;
  entries: readonly Entry[];
}

/** Lower case, without accents, and "colour" as "color", in words. */
const wordsOf = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("colour", "color")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/**
 * The pieces that every word of `query` fits: it starts a word of the title, of another name for the
 * piece or of its description. "date pick" finds Date Picker. Groups with nothing left are gone.
 */
export function findPieces(groups: readonly EntryGroup[], query: string): readonly EntryGroup[] {
  const wanted = wordsOf(query);
  if (wanted.length === 0) return groups;
  const fits = ({ title, description, keywords }: Entry) => {
    const words = wordsOf([title, description, ...keywords].join(" "));
    // Names people write as one word or as two: "checkbox", "check box".
    const joined = [title, ...keywords].map((name) => wordsOf(name).join(""));
    return (
      wanted.every((part) => [...words, ...joined].some((word) => word.startsWith(part))) ||
      joined.some((name) => name.startsWith(wanted.join("")))
    );
  };
  return groups.flatMap((group) => {
    const entries = group.entries.filter(fits);
    return entries.length > 0 ? [{ ...group, entries }] : [];
  });
}
