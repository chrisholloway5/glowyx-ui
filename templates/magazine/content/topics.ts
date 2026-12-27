import type { Topic } from "glowyx-ui";
import { addressOf } from "./paper";

export interface Subject extends Topic {
  /** At the top of its page, and for search engines: 41 to 169 letters. */
  description: string;
  /** Up to three pieces for somebody who is new to it, in the order to read them in, and why. */
  begin?: readonly { file: string; why: string }[];
  /** The rest in parts, if it falls into some. What stands in none of them is in the list below. */
  parts?: readonly { title: string; text?: string; files: readonly string[]; numbered?: boolean }[];
  /** Subjects that somebody who reads this may like too. */
  near: readonly string[];
}

const subject = (
  id: string,
  name: string,
  more: Omit<Subject, "id" | "name" | "href">,
): Subject => ({
  id,
  name,
  href: addressOf(`/topics/${id}`),
  ...more,
});

/**
 * What the magazine is about. The menu, the front page and the foot have them in this order, and an article
 * names one or more of them by the first word: `topic: boats`.
 */
export const topics: readonly Subject[] = [
  subject("boats", "Boats", {
    description:
      "Wooden ones, mostly, and mostly out of the water. What holds them together, what takes them apart, and what it costs.",
    begin: [
      {
        file: "how-to-tell-a-good-boat-from-the-quay",
        why: "Before you spend anything. Seven things to look at, and the paint isn’t one of them.",
      },
      {
        file: "three-knots-worth-an-evening",
        why: "You need these three before you need a boat, and a chair leg will do to learn them.",
      },
      {
        file: "caulking-or-how-to-listen-to-a-seam",
        why: "The longest job there is. Whoever still likes boats after this may buy one.",
      },
    ],
    parts: [
      {
        title: "The boat in the barn",
        text: "One old boat in five parts, from the first look to the first leak.",
        files: [
          "a-boat-that-waited-thirty-years",
          "what-forty-coats-of-paint-were-hiding",
          "drying-a-hull-slowly-enough-that-nothing-splits",
          "two-new-planks",
          "back-in-the-water",
        ],
        numbered: true,
      },
    ],
    near: ["workshop", "harbour", "people"],
  }),
  subject("workshop", "Workshop", {
    description:
      "One thing at a time, with its measurements, its price and its mistakes. Mostly wood, some iron, and a good deal of oil.",
    begin: [
      {
        file: "sharpening-a-chisel-without-a-guide",
        why: "Everything else in here goes better afterwards.",
      },
      {
        file: "rust-is-a-slow-fire",
        why: "Costs nothing, and saves what you have already.",
      },
      {
        file: "a-handle-for-an-old-spade",
        why: "The first thing to make: an afternoon, and it is used the next day.",
      },
    ],
    near: ["boats", "people", "books"],
  }),
  subject("kitchen", "Kitchen", {
    description:
      "What is cheap this week and what can be done with it, written down by somebody who has done it at least three times.",
    begin: [
      {
        file: "smoke-salt-and-the-mackerel-in-between",
        why: "Half an hour, and nothing in it that you would have to buy but the fish.",
      },
      {
        file: "bread-for-people-who-work-nights",
        why: "For a weekend on which you are up anyway.",
      },
    ],
    near: ["garden", "people"],
  }),
  subject("garden", "Garden", {
    description:
      "Salt, wind and a bucket of water. What grows here all the same, counted at the end of the year and not at its beginning.",
    begin: [
      {
        file: "what-to-plant-where-the-wind-never-stops",
        why: "Twelve that stay. Begin with these, and with nothing else.",
      },
      {
        file: "nettles-are-a-crop",
        why: "You have them already.",
      },
    ],
    near: ["kitchen", "harbour"],
  }),
  subject("harbour", "Harbour", {
    description:
      "The ferry, the crane, the wall and the water. Who decides, what it costs, and what they said when we asked again.",
    begin: [
      {
        file: "why-this-town-needs-a-magazine",
        why: "The first piece of the first issue. It has a pump in it.",
      },
      {
        file: "the-highest-water-that-anybody-remembers",
        why: "One night in December 2019, by the hour. Everything since then has to do with it.",
      },
      {
        file: "who-owns-the-mud",
        why: "Five offices and a shopping trolley. It explains the town better than we could.",
      },
    ],
    near: ["people", "boats", "letters"],
  }),
  subject("people", "People", {
    description:
      "Those who can do something that others can’t any more, or not yet. We go and watch, and mostly we are given something to hold.",
    begin: [
      {
        file: "a-repair-shop-that-sends-work-away",
        why: "A drawer with 214 cards. You will want one.",
      },
      {
        file: "eleven-people-who-carried-the-paper-upstairs",
        why: "Why there is still a magazine.",
      },
    ],
    near: ["workshop", "harbour"],
  }),
  subject("books", "Books", {
    description:
      "Old ones, new ones and a few that nobody ought to buy. We say so in time, and what the book could do instead.",
    near: ["people", "workshop"],
  }),
  subject("letters", "Letters", {
    description:
      "What you wrote, and what became of it. We read all of them, print some, and answer those that have a question in them.",
    near: ["harbour", "people"],
  }),
];

/** One of them, by the word that an article has. */
export const topicOf = (id: string) => topics.find((topic) => topic.id === id);
