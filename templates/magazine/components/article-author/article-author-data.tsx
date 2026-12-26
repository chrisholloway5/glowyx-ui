import type { Author, Person } from "glowyx-ui";
import { paper } from "@/content/paper";

/** Somebody who writes. An `Author` of your articles will do as it is. */
export interface Writer extends Omit<Author, "picture" | "links"> {
  /** The address of a portrait, or an element that fills a square. Without one: the initials. */
  picture?: Person["picture"];
  /** Where else to find somebody. Say whose it is: "Ines's website". The kind gives it an icon. */
  links?: readonly { label: string; href: string; kind?: "website" | "email" | "profile" }[];
  /** What else to read by the same hand: two titles, not ten. */
  articles?: readonly { title: string; href: string }[];
}

/** Somebody who knows the subject and has read the piece. It takes all three to be worth something. */
export interface Checker {
  name: string;
  role: string;
  /** The day, "2026-04-09". */
  date: string;
  href?: string;
}

export const text = {
  title: "About the author",
};

export const labels = {
  /** The title above several. */
  titleOfSeveral: "About the authors",
  more: (name: string) => `More by ${name}`,
  checked: "Checked by",
};

/** The language of the date. */
export const locale: string = paper.locale;

/** Keep one record for each person, and what is said here is the same below every piece. */
export const authors: readonly Writer[] = [];

/** For advice that people act on. `null` for a story. */
export const checker: Checker | null = null;
