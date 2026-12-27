import type { Article, Topic } from "glowyx-ui";
import type { ReactNode } from "react";
import { paper } from "@/content/paper";

/** What people read. */
export const text = { title: "", description: "" };

export const labels = {
  /** The name of the way to this page, for a screen reader. */
  trail: "You are here",
  count: (count: number, since: string) =>
    count === 1 ? `1 piece, from ${since}` : `${count} pieces since ${since}`,
  /** On the button that opens a long introduction. */
  more: "Read on",
  less: "Show less",
  begin: "Begin here",
  /** Above what is neither picked nor in a part, and above the one list of a small subject. */
  rest: "Everything else, newest first",
  only: "Newest first",
  near: "Close by",
  updated: "Updated",
  minutes: (minutes: number) => `${minutes} min read`,
  none: "Nothing has come out on this yet.",
  /** From the second page on. */
  page: (page: number | string, pages: number | string) => `Page ${page} of ${pages}`,
  start: "Back to the beginning",
  /** The words of the pages' links. */
  pages: "Pages",
  previous: "Newer",
  next: "Older",
  number: (page: string) => `Page ${page}`,
  position: (page: string, pages: string) => `${page} of ${pages}`,
  between: "More pages",
};

/** The language of the dates. */
export const locale: string = paper.locale;

export interface PlainLink {
  label: string;
  href: string;
}

/** The pages above this one. */
export const trail: readonly PlainLink[] = [];

/** How to hear of new pieces, or `null`. Say what comes and how often. */
export interface Follow {
  text: string;
  mail?: PlainLink;
  feed?: PlainLink;
}

export const follow: Follow | null = null;

/** An article as the other pages have it. Only this much of it is needed here. */
export interface TopicPiece
  extends Pick<Article, "id" | "href" | "title" | "published" | "updated" | "words"> {
  /** A picture, for one that stands under "Begin here". */
  media?: ReactNode;
}

/** Everything on the subject, in any order. */
export const pieces: readonly TopicPiece[] = [];

/** Up to three for somebody who is new to the subject, by their ids, in the order to read them in. */
export const picks: readonly { id: string; why: string }[] = [];

/** The subject in parts, in your order. A piece that is picked above isn't repeated here. */
export interface TopicPart {
  title: string;
  text?: string;
  /** The ids of its pieces, in the order to read them in. */
  pieces: readonly string[];
  /** For parts that follow on from each other. */
  numbered?: boolean;
}

export const parts: readonly TopicPart[] = [];

/** Subjects that somebody who reads this may like too. */
export const near: readonly Topic[] = [];

/** The address of the first page, and of the others with `{page}` in place of the number. */
export const home = "";
export const pageHref = "?page={page}";
