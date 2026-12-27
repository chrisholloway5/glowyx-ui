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
