import type { Article, PlainDate } from "glowyx-ui";
import type { ReactNode } from "react";
import { paper } from "@/content/paper";

export const labels = {
  /** The name of the list of headings, beside the text or above it. */
  contents: "In this piece",
  part: (part: number, parts: number) => `Part ${part} of ${parts}`,
  /** Before the day of the last change, which shows if that was more than a day after the first. */
  updated: "Updated",
  minutes: (minutes: number) => `${minutes} min read`,
  /** Beside the title, for a piece that something had to be put right in. It leads to the foot. */
  corrected: "What we put right",
  /** The name of a list of several topics, for a screen reader. */
  topics: "Topics",
  /** Above the footnotes, and what a screen reader hears at them. */
  notes: "Notes",
  note: "Note",
  allNotes: "All notes",
  backToText: (note: string, place: number | undefined) =>
    place === undefined
      ? `Back to note ${note} in the text`
      : `Back to note ${note}, place ${place}`,
  corrections: "Put right",
  /** The name of the buttons, for a screen reader, and what each of them does. */
  share: "Share this piece",
  shareDevice: "Share",
  copy: "Copy link",
  copied: "Link copied",
  notCopied: "Not copied",
  email: "Send by email",
  /** The sign beside a heading. */
  copyHeading: "Copy link to this part",
  /** The name of the two links to the parts before and after, for a screen reader. */
  series: "The other parts",
};

/** The language of the dates. */
export const locale: string = paper.locale;

/** As your blog has it. The time to read comes from `words`, their number in the text. */
export const article: Article = {
  id: "article",
  href: "",
  title: "",
  summary: "",
  topics: [],
  authors: [],
  published: "",
};

/** The page with all parts of the series, or `null`. */
export const seriesHref: string | null = null;

/** An `Avatar` for each author, or `null`: then the authors' own pictures, or their initials. */
export const portraits: ReactNode = null;

/**
 * The largest thing in the window, so it should come first: an `img` with `width`, `height` and
 * `fetchPriority="high"`, and never `loading="lazy"`. `null` for none.
 */
export const picture: ReactNode = null;

/** What the picture doesn't say by itself, and whose it is. Either may be `null`. */
export const caption: ReactNode = null;
export const credit: ReactNode = null;

/** What comes before the first heading. */
export const opening: ReactNode = null;

export interface ArticlePart {
  /** Two parts may have the same title: the address of the second then ends in a 2. */
  title: string;
  /** Its address on the page, if it isn't to be made of the title. */
  id?: string;
  /** Whether it belongs to the part before it, one step further in. */
  sub?: boolean;
  content: ReactNode;
}

/**
 * The text by its headings, so that the contents beside it are always right. Everything that
 * `Prose` sets may stand in it, and every component. A text from MDX or a CMS goes in as `children`.
 */
export const parts: readonly ArticlePart[] = [];

export interface ArticleCorrection {
  date: PlainDate;
  /** What it said, and what is right. */
  text: ReactNode;
}

/** What had to be put right, the newest first. It stands at the foot, and a link beside the title leads there. */
export const corrections: readonly ArticleCorrection[] = [];

export interface ArticleNeighbour {
  title: string;
  href: string;
  /** Which it is, such as "Part 3". */
  label: string;
}

/** The part before this one and the part after it, or `null`. */
export const previous: ArticleNeighbour | null = null;
export const next: ArticleNeighbour | null = null;
