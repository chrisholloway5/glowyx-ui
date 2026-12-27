/** The words that the pieces write themselves: words.json, and the list in the guide to other languages. */

/** The file with all of them, for whoever translates. */
export const WORDS = "/words.json";

/** A name of a prop, or of one of the words in a set, with what it says in English. */
export type Words = { [name: string]: string | Words };

export interface PieceWords {
  id: string;
  title: string;
  /** By the props type they belong to, such as `DialogContentProps`. */
  words: Record<string, Words>;
}

/** What words.json says of a piece. */
export interface FiledWords extends Omit<PieceWords, "id"> {
  /** Its category and the address of its page. Code that several pieces share has neither. */
  category?: string;
  page?: string;
}
/** By a piece's id. */
export type WordFile = Readonly<Record<string, FiledWords>>;

/** The props that hold words, each once: several parts of a piece may have the same. */
export function propsOf(words: FiledWords["words"]): [prop: string, says: string | Words][] {
  const props = new Map<string, string | Words>();
  for (const [prop, says] of Object.values(words).flatMap((each) => Object.entries(each))) {
    const before = props.get(prop);
    const areSets = typeof before === "object" && typeof says === "object";
    props.set(prop, areSets ? { ...says, ...before } : (before ?? says));
  }
  return [...props];
}

/** The words of a set in a row, those of a set in it with both names: `item.remove`. */
export const wordsIn = (words: Words): [name: string, says: string][] =>
  Object.entries(words).flatMap(([name, says]): [string, string][] =>
    typeof says === "string"
      ? [[name, says]]
      : wordsIn(says).map(([inner, word]) => [`${name}.${inner}`, word]),
  );
