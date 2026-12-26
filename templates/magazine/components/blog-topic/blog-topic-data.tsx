import { type Article, SamplePicture, type Topic } from "glowyx-ui";
import type { ReactNode } from "react";

/** What people read. The magazine, its town and everybody in it are made up. */
export const text = {
  title: "Boats",
  /** An empty line begins a new paragraph. */
  description:
    "How to find one, what it is made of, and how to keep it on top of the water. Most of this is about wood, since most of what floats in Varrowby is wood.\n\nMarta Ellingrud, who builds them, reads every page before it is printed. Where we didn’t listen to her, the correction says so.",
};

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
export const locale = "en-GB";

export interface PlainLink {
  label: string;
  href: string;
}

/** The pages above this one. */
export const trail: readonly PlainLink[] = [
  { label: "Front page", href: "#front" },
  { label: "Subjects", href: "#subjects" },
];

/** How to hear of new pieces, or `null`. Say what comes and how often. */
export interface Follow {
  text: string;
  mail?: PlainLink;
  feed?: PlainLink;
}
export const follow: Follow | null = {
  text: "One mail on the day something new on boats comes out. That is about once a month.",
  mail: { label: "Send me those", href: "#follow" },
  feed: { label: "Boats as a feed", href: "#feed" },
};

/** An article as the other pages have it. Only this much of it is needed here. */
export interface TopicPiece
  extends Pick<Article, "id" | "href" | "title" | "published" | "updated" | "words"> {
  /** A picture, for one that stands under "Begin here". */
  media?: ReactNode;
}

const piece = (
  published: string,
  title: string,
  words: number,
  more?: Partial<TopicPiece>,
): TopicPiece => {
  const id = title
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-");
  return { id, href: `#${id}`, title, published, words, ...more };
};

/** Everything on the subject, in any order. */
export const pieces: readonly TopicPiece[] = [
  piece("2026-06-05", "Back in the water", 2300),
  piece("2026-04-09", "Two new planks", 1300, { updated: "2026-05-28" }),
  piece("2026-03-15", "Drying a hull slowly enough that nothing splits", 1840, {
    updated: "2026-04-02",
  }),
  piece("2026-03-08", "What forty coats of paint were hiding", 1520),
  piece("2026-03-03", "A boat that waited thirty years", 1960, { updated: "2026-04-09" }),
  piece("2025-09-04", "A boat in the kitchen", 1610),
  piece("2025-04-20", "What the tide brings to a workshop", 920),
  piece("2024-09-14", "Three knots worth an evening", 1150, {
    media: <SamplePicture scene="harbour" label="" />,
  }),
  piece("2024-07-07", "No two pairs of oars are alike", 1380),
  piece("2023-11-05", "A winter cover from a lorry’s tarpaulin", 940),
  piece("2023-06-11", "She has a name. Don’t paint over it", 700),
  piece("2022-12-11", "Ice on the slip", 860),
  piece("2022-07-24", "Learning to scull at sixty", 1240),
  piece("2021-11-14", "How I learnt to trust a clamp", 1060),
  piece("2019-10-27", "The yard that builds one a year", 2120),
  piece("2019-06-23", "Caulking, or how to listen to a seam", 1700, {
    media: <SamplePicture scene="workshop" label="" />,
  }),
  piece("2018-09-23", "Eleven hours in a dinghy for two", 2480),
  piece("2017-09-17", "A keel from two railway sleepers", 1330),
  piece("2017-01-15", "Planks from a storm", 990),
  piece("2016-08-21", "How to tell a good boat from the quay", 1450, {
    media: <SamplePicture scene="hills" label="" />,
  }),
];

/** Up to three for somebody who is new to the subject, by their ids, in the order to read them in. */
export const picks: readonly { id: string; why: string }[] = [
  {
    id: "how-to-tell-a-good-boat-from-the-quay",
    why: "Before you spend anything. Seven things to look at, and the paint isn’t one of them.",
  },
  {
    id: "three-knots-worth-an-evening",
    why: "You need these three before you need a boat, and a chair leg will do to learn them.",
  },
  {
    id: "caulking-or-how-to-listen-to-a-seam",
    why: "The longest job there is. Whoever still likes boats after this may buy one.",
  },
];

/** The subject in parts, in your order. A piece that is picked above isn't repeated here. */
export interface TopicPart {
  title: string;
  text?: string;
  /** The ids of its pieces, in the order to read them in. */
  pieces: readonly string[];
  /** For parts that follow on from each other. */
  numbered?: boolean;
}
export const parts: readonly TopicPart[] = [
  {
    title: "The boat in the barn",
    text: "One old boat in five parts, from the first look to the first leak.",
    pieces: [
      "a-boat-that-waited-thirty-years",
      "what-forty-coats-of-paint-were-hiding",
      "drying-a-hull-slowly-enough-that-nothing-splits",
      "two-new-planks",
      "back-in-the-water",
    ],
    numbered: true,
  },
  {
    title: "Wood",
    text: "Where it comes from, what holds it, and who still cuts it.",
    pieces: [
      "planks-from-a-storm",
      "a-keel-from-two-railway-sleepers",
      "how-i-learnt-to-trust-a-clamp",
      "the-yard-that-builds-one-a-year",
    ],
  },
  {
    title: "On the water",
    text: "Wet, cold and slow, in the words of people who went again.",
    pieces: [
      "learning-to-scull-at-sixty",
      "no-two-pairs-of-oars-are-alike",
      "eleven-hours-in-a-dinghy-for-two",
      "ice-on-the-slip",
    ],
  },
];

/** Subjects that somebody who reads this may like too. */
export const near: readonly Topic[] = [
  { id: "workshop", name: "Workshop", href: "#topic-workshop" },
  { id: "harbour", name: "Harbour", href: "#topic-harbour" },
  { id: "people", name: "People", href: "#topic-people" },
];

/** The address of the first page, and of the others with `{page}` in place of the number. */
export const home = "#boats";
export const pageHref = "?page={page}";
