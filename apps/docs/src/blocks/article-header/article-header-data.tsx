import { type Article, Avatar, SamplePicture, SamplePortrait } from "glowyx-ui";
import type { ReactNode } from "react";

export const labels = {
  /** Before the day of the last change, which shows if that was more than a day after the first. */
  updated: "Updated",
  minutes: (minutes: number) => `${minutes} min read`,
  /** In place of the names from the third on, where there are four authors or more. */
  others: (count: number) => `${count} others`,
  /** The name of a list of several topics, for a screen reader. */
  topics: "Topics",
};

/** The language of the dates. */
export const locale = "en-US";

/** The page with all articles, or `null`. */
export const back: { label: string; href: string } | null = {
  label: "All stories",
  href: "#stories",
};

/** As your blog has it. The time to read comes from `words`, their number in the text. */
export const article: Article = {
  id: "thirty-years",
  href: "#thirty-years",
  title: "A boat that waited thirty years",
  summary:
    "She stood behind a hay cart with her name still on the stern. How to tell in one afternoon whether an old rowing boat is worth a winter of your life.",
  topics: [{ id: "boats", name: "Boats", href: "#boats" }],
  authors: [{ id: "ines", name: "Ines Haddad", href: "#ines" }],
  published: "2026-03-03",
  updated: "2026-04-09",
  words: 2070,
};

/** An `Avatar` for each author, or `null`: then the authors' own pictures, or their initials. */
export const portraits: ReactNode = (
  <Avatar>
    <SamplePortrait seed={7} crop="head" className="size-full" />
  </Avatar>
);

/**
 * The largest thing in the window, so it should come first: an `img` with `width`, `height` and
 * `fetchPriority="high"`, and never `loading="lazy"`. A `video` does as well. `null` for none.
 */
export const picture: ReactNode = <SamplePicture scene="harbour" />;

/** What the picture doesn't say by itself, and whose it is. Either may be `null`. */
export const caption: ReactNode =
  "The harbour she was built for. The barn stands two miles inland.";
export const credit: ReactNode = "Drawing: Glowyx UI";
