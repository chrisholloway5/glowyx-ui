import type { Article, Topic } from "glowyx-ui";
import { paper } from "@/content/paper";

export const text = { title: "", description: "" };

export const labels = {
  /** The name of the list of years, for a screen reader. */
  years: "Years",
  /** The name of the field, and what stands in it as long as it is empty. */
  find: "Find in the titles",
  /** The same once `inside` leads to the words of the pieces. */
  findInside: "Find in all pieces",
  clearFind: "Clear the words",
  /** The name of the subjects to choose from, and the first of them. */
  topics: "Subjects",
  all: "All subjects",
  /** Beside a year, and above the list once somebody looks for something. */
  count: (count: number) => (count === 1 ? "1 piece" : `${count} pieces`),
  /** In place of the list. */
  none: "No title has these words. The text of a piece isn’t searched here.",
  noneInside: "No piece has these words.",
  /** While the words of the pieces are on their way, and when they didn't come. */
  opening: "Opening the pieces…",
  failed: "Only the titles were searched: the pieces themselves didn’t load.",
  retry: "Try again",
  /** Before the first piece, and for a subject without one. */
  empty: "Nothing has come out here yet.",
  /** Takes the words and the subject away. */
  clear: "Show everything",
};

/** The language of the dates. */
export const locale: string = paper.locale;

/**
 * The address of a file with what stands in the pieces, as `{ "two-new-planks": "The steam box is …" }`: all words
 * of each piece under its id. The search then finds them too, and shows the place. The browser asks for the file as
 * soon as somebody goes into the field, and never before. `null`: titles alone.
 */
export const inside: string | null = null;

/** An article as the other pages have it. Only this much of it is needed here. */
export type ArchivePiece = Pick<Article, "id" | "href" | "title" | "published" | "topics">;

/** The subjects to choose from, in the order of your header. */
export const topics: readonly Topic[] = [];

/** What to say of a year without a piece, by its number. Without a word here it isn't mentioned. */
export const gaps: Readonly<Record<string, string>> = {};

/** In any order: the page sorts them. */
export const pieces: readonly ArchivePiece[] = [];
