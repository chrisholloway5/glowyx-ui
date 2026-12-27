import type { Article, Person } from "glowyx-ui";
import type { ReactNode } from "react";
import { paper } from "@/content/paper";

/** The words of the page. */
export const labels = {
  /** Counted from the list, so that it is always true. */
  count: (count: number, since: string) =>
    count === 1 ? `1 piece, from ${since}` : `${count} pieces since ${since}`,
  /** For somebody who has left. Their page stays, since every piece of theirs leads to it. */
  left: (until: string) => `Wrote here until ${until}`,
  /** Above what they are working on. */
  desk: "On the desk now",
  feed: (name: string) => `All of ${name} as a feed`,
  /** What a screen reader hears for the ways to reach them, with the label that a link has of its own. */
  email: (name: string, label?: string) => `Write to ${name}${label ? `, ${label}` : ""}`,
  phone: (name: string, label?: string) => `Call ${name}${label ? `, ${label}` : ""}`,
  website: (name: string, label?: string) => `Website of ${name}${label ? `, ${label}` : ""}`,
  profile: (name: string, label?: string) => (label ? `${name} on ${label}` : `Profile of ${name}`),
  /** On the button that opens a long text, and what a screen reader hears after it. */
  more: "Read on",
  less: "Show less",
  about: (name: string) => `about ${name}`,
  /** The name of the subjects to choose from, and the first of them. */
  topics: "Subjects",
  all: "Everything",
  newest: "Newest",
  /** Above the older pieces, which have one line each. */
  before: "Before that",
  /** Beside a piece that others wrote too. */
  together: (names: string) => `with ${names}`,
  updated: "Updated",
  minutes: (minutes: number) => `${minutes} min read`,
  /** For somebody who has just begun. */
  none: "The first piece isn’t out yet.",
};

/** The language of the dates. */
export const locale: string = paper.locale;

/** Somebody who writes, with what stands on their own page alone. */
export interface Writer extends Person {
  /** The month in which they left: "2024-06". It takes away the ways to reach them. */
  until?: string;
  /** What they are working on: a sentence, and gone as soon as it is done. */
  desk?: ReactNode;
  /** The address of a feed with their pieces. */
  feed?: string;
}

/** An empty line in `bio` begins a new paragraph. */
export const person: Writer = { id: "", name: "" };

/** An article as the other pages have it. The older ones need neither a summary nor a picture. */
export interface AuthorPiece extends Omit<Article, "summary"> {
  summary?: string;
  /** Your picture, in place of the one that `picture` names. */
  media?: ReactNode;
}

/** Everything they wrote, in any order, and also what they wrote with others. */
export const pieces: readonly AuthorPiece[] = [];
