import type { Article, PlainDate } from "glowyx-ui";
import type { ReactNode } from "react";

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
