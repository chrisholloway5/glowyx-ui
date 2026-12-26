import { type Article, type Author, SamplePicture, type Topic } from "glowyx-ui";
import type { ReactNode } from "react";

/** What people read. The magazine, its town and everybody in it are made up. */
export const text = { title: "Read next" };

export const labels = {
  /** Why a piece stands here, in the words of what it was chosen by. */
  part: (part: number, series: string) => `Part ${part} of ${series}`,
  also: (topic: string) => `Also in ${topic}`,
  /** For one that the editor has put here, and that shares neither subject nor series. */
  chosen: "Our editor’s choice",
  /** The way to everything on the subject. */
  all: (topic: string) => `All of ${topic}`,
  /** When no other piece fits. */
  none: (topic: string) => `Nothing else follows on from this one. The rest of ${topic} is here:`,
  minutes: (minutes: number) => `${minutes} min read`,
};

/** The language of the dates. */
export const locale = "en-GB";

const topic = (id: string, name: string): Topic => ({ id, name, href: `#topic-${id}` });
const boats = topic("boats", "Boats");
const workshop = topic("workshop", "Workshop");
const people = topic("people", "People");

const by = (id: string, name: string): Author => ({ id, name });
const ines = by("ines", "Ines Haddad");
const marta = by("marta", "Marta Ellingrud");
const dov = by("dov", "Dov Merrick");

const barn = (part: number) => ({ id: "barn", title: "The boat in the barn", part, parts: 5 });

/** The piece that people have just read, or as much of it as the choice needs. */
export type ReadPiece = Pick<Article, "id" | "topics" | "published" | "series">;
export const article: ReadPiece = {
  id: "two-new-planks",
  topics: [boats],
  published: "2026-04-09",
  series: barn(4),
};

/** An article as the other pages have it. */
export interface NextPiece extends Article {
  /** Your picture, in place of the one that `picture` names. */
  media?: ReactNode;
}

/** All your pieces, or the last hundred. What fits is chosen from them. */
export const pieces: readonly NextPiece[] = [
  {
    id: "back-in-the-water",
    href: "#back-in-the-water",
    title: "Back in the water",
    summary:
      "She floated, then she leaked, and by the evening she had stopped. What a dry hull does in its first six hours, and why nobody should bail in a hurry.",
    topics: [boats],
    authors: [ines],
    published: "2026-06-05",
    words: 2300,
    series: barn(5),
    media: <SamplePicture scene="harbour" label="" />,
  },
  {
    id: "drying-a-hull",
    href: "#drying-a-hull",
    title: "Drying a hull slowly enough that nothing splits",
    summary: "Eleven weeks, two wet sheets and a thermometer. The barn did most of the work.",
    topics: [boats],
    authors: [ines],
    published: "2026-03-15",
    words: 1840,
    series: barn(3),
    media: <SamplePicture scene="workshop" label="" />,
  },
  {
    id: "a-boat-in-the-kitchen",
    href: "#a-boat-in-the-kitchen",
    title: "A boat in the kitchen",
    summary: "Four metres long, in a flat on the second floor. It came out by the window.",
    topics: [boats],
    authors: [ines],
    published: "2025-09-04",
    words: 1610,
    media: <SamplePicture scene="room" label="" />,
  },
  {
    id: "what-the-tide-brings",
    href: "#what-the-tide-brings",
    title: "What the tide brings to a workshop",
    summary: "Oak, mostly. And once a year a door.",
    topics: [boats, workshop],
    authors: [marta],
    published: "2025-04-20",
    words: 920,
    media: <SamplePicture scene="hills" label="" />,
  },
  {
    id: "the-last-chandler",
    href: "#the-last-chandler",
    title: "The last chandler on Weir Street",
    summary: "He sells by the metre, by the pound and by the story.",
    topics: [people],
    authors: [dov],
    published: "2026-04-23",
    words: 1450,
    media: <SamplePicture scene="street" label="" />,
  },
];

/** Ids of those that you put first by hand. The rest is found by subject, series and time. */
export const picks: readonly string[] = ["back-in-the-water", "the-last-chandler"];

/** Ids of those that stand on the page already, such as the one before this in Article: Ending. */
export const exclude: readonly string[] = [];
