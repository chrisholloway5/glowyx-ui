import { type Article, type Author, SamplePicture, SamplePortrait, type Topic } from "glowyx-ui";
import type { ReactNode } from "react";

/** The magazine, its town and everybody in it are made up. */
export const text = { title: "Today in Varrowby" };

export const labels = {
  /** At the head: how old the page is. Below a header that has the date, write the time alone. */
  asOf: (time: string, day: string) => `As of ${time} on ${day}`,
  /** In its place, once more has come out. */
  fresh: (count: number, time: string) =>
    count === 1 ? `1 new piece since ${time}` : `${count} new pieces since ${time}`,
  show: "Show them",
  /** Beside the time of a change. */
  updated: "Updated",
  /** The names of the two lists with the lead, for a screen reader and for the eye. */
  updates: "What has changed",
  beside: "More on this",
  briefs: "In brief",
  allBriefs: "All briefs",
  opinions: "In our opinion, and yours",
  minutes: (minutes: number) => `${minutes} min read`,
  /** As long as nothing has come out. */
  none: "Nothing has come out yet.",
};

/** The language of the dates. */
export const locale = "en-GB";

/** When this page was put together. Yours is `new Date().toISOString()`, on the server that does it. */
export const now = "2026-06-09T14:45";

/** An article as the other pages have it. */
export interface MagazinePiece extends Article {
  /** Your picture, in place of the one that `picture` names. `null` for a piece that has none. */
  media?: ReactNode;
  /** What has changed in a story that goes on, in any order. The lead shows the last three. */
  updates?: readonly { time: string; text: string }[];
}

/** News of one line. A moment without a zone is on your own clock. */
export interface Brief {
  id: string;
  href: string;
  title: string;
  published: string;
}

const topic = (id: string, name: string): Topic => ({ id, name, href: `#topic-${id}` });
const boats = topic("boats", "Boats");
const workshop = topic("workshop", "Workshop");
const kitchen = topic("kitchen", "Kitchen");
const garden = topic("garden", "Garden");
const harbour = topic("harbour", "Harbour");
const people = topic("people", "People");

/** The subjects that get a band, in the order of your header. One with fewer than two pieces left has none. */
export const topics: readonly Topic[] = [boats, workshop, kitchen, garden, harbour, people];

const by = (id: string, name: string): Author => ({ id, name, href: `#author-${id}` });
const ruth = by("ruth", "Ruth Ansbury");
const ines = by("ines", "Ines Haddad");
const marta = by("marta", "Marta Ellingrud");
const tomas = by("tomas", "Tomas Wray");
const noor = by("noor", "Noor Castell");
const dov = by("dov", "Dov Merrick");
const eluned = by("eluned", "Eluned Frayne");

/** One piece of the sample. Yours come from your files or your CMS, with an address of their own each. */
const piece = (
  published: string,
  about: Topic,
  title: string,
  authors: readonly Author[],
  more: Partial<MagazinePiece> = {},
): MagazinePiece => {
  const id = title
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
  return { id, href: `#${id}`, title, summary: "", published, topics: [about], authors, ...more };
};

/** Everything that may stand on the page, in any order. Each piece finds one place and never a second. */
export const pieces: readonly MagazinePiece[] = [
  piece("2026-06-08", harbour, "The ferry will stop here again, on Sundays", [dov], {
    summary:
      "From 5 July it comes at ten past nine and at twenty to six, and it ties up on the wrong side of the harbour.",
    words: 340,
    media: <SamplePicture scene="harbour" label="" />,
    updates: [
      {
        time: "2026-06-09T14:20",
        text: "The council has found the bench. It stands in front of the council.",
      },
      {
        time: "2026-06-09T11:05",
        text: "A goat travels for nothing too, as long as somebody holds it. We asked.",
      },
    ],
  }),
  piece("2026-06-05", boats, "Back in the water", [ines], {
    summary:
      "She floated, then she leaked, and by the evening she had stopped. What a dry hull does in its first six hours, and why nobody should bail in a hurry.",
    words: 2300,
    media: <SamplePicture scene="workshop" label="" />,
  }),
  piece("2026-06-03", kitchen, "Bread for people who work nights", [noor], {
    summary: "Four bakers, one oven, and a loaf that has to be good at three in the morning.",
    words: 1420,
    media: <SamplePicture scene="table" label="" />,
  }),
  piece(
    "2026-06-01",
    topic("letters", "Letters"),
    "You wrote: the right way to coil a rope",
    [ruth],
    {
      summary:
        "Fourteen of you say clockwise, nine say it depends on the rope, and three sent us the rope.",
    },
  ),
  piece("2026-05-27", people, "A repair shop that sends work away", [dov], {
    summary:
      "They mend what they can. For everything else they know somebody, and they write down the number.",
    words: 1680,
    media: <SamplePicture scene="machine" label="" />,
  }),
  piece("2026-05-24", garden, "What to plant where the wind never stops", [tomas], {
    summary: "Twelve plants that lie down in a gale and get up again, and four that only look it.",
    words: 1240,
    media: <SamplePicture scene="hills" label="" />,
  }),
  piece("2026-05-19", harbour, "The crane comes down in August", [dov]),
  piece("2026-05-14", workshop, "Three kinds of oil, and which one stays sticky", [ines], {
    summary: "Eleven boards, eleven weeks on a windowsill, and one that still takes fingerprints.",
    words: 1180,
    media: <SamplePicture scene="object" seed={3} label="" />,
  }),
  piece(
    "2026-05-10",
    topic("books", "Books"),
    "A cookbook with no pictures and no patience",
    [eluned],
    {
      summary:
        "It says “cook until done” on every other page. By the fourth evening I knew when that is.",
    },
  ),
  piece("2026-05-03", kitchen, "Smoke, salt, and the mackerel in between", [noor]),
  piece("2026-04-23", people, "The last chandler on Weir Street", [dov]),
  piece("2026-04-09", boats, "Two new planks", [ines, marta]),
  piece("2026-03-22", garden, "An allotment behind the gasworks", [tomas]),
  piece("2026-03-15", boats, "Drying a hull slowly enough that nothing splits", [ines]),
  piece("2026-03-08", boats, "What forty coats of paint were hiding", [ines]),
  piece("2026-01-18", workshop, "Sharpening a chisel without a guide", [ines]),
  piece("2025-12-14", kitchen, "A pudding that is older than the house", [noor]),
  piece("2025-11-23", workshop, "The sound of a plane that is set right", [ines]),
  piece("2025-11-23", workshop, "A handle for an old spade", [ines]),
  piece("2025-11-06", people, "She tunes the bells, and can’t stand music at dinner", [dov]),
  piece("2025-10-19", harbour, "Who owns the mud?", [dov]),
  piece("2025-09-21", garden, "Leave the seed heads, and see who comes", [tomas]),
  piece("2025-07-27", kitchen, "Cold soup for a crew of nine", [noor]),
  piece("2025-07-06", harbour, "One day at the fish market, from three in the morning", [dov]),
];

/** The id of the piece on top. Without one, or once it is gone, the newest stands there. */
export const lead: string | null = "the-ferry-will-stop-here-again-on-sundays";

/** Ids of those below it that belong to the same story. */
export const beside: readonly string[] = ["the-crane-comes-down-in-august", "who-owns-the-mud"];

/** Ids of those that say what somebody thinks. */
export const opinions: readonly string[] = [
  "you-wrote-the-right-way-to-coil-a-rope",
  "a-cookbook-with-no-pictures-and-no-patience",
];

/** The faces beside them, by the id of the author. */
export const portraits: Readonly<Record<string, ReactNode>> = {
  ruth: <SamplePortrait seed={3} crop="head" className="size-full" />,
  eluned: <SamplePortrait seed={11} crop="head" className="size-full" />,
};

/** In any order. Those of today have their time, and the others their day. */
export const briefs: readonly Brief[] = [
  {
    id: "coast-road",
    href: "#brief-coast-road",
    title: "The coast road is open again. It is still bumpy",
    published: "2026-06-09T13:05",
  },
  {
    id: "low-water",
    href: "#brief-low-water",
    title: "Low water at ten to five. The slip is free until seven",
    published: "2026-06-09T11:40",
  },
  {
    id: "one-oar",
    href: "#brief-one-oar",
    title: "Found on the east quay: one oar, left-handed",
    published: "2026-06-09T09:15",
  },
  {
    id: "mackerel",
    href: "#brief-mackerel",
    title: "Mackerel: plenty. Herring: ask again on Thursday",
    published: "2026-06-09T07:00",
  },
  {
    id: "library",
    href: "#brief-library",
    title: "The library takes back books from before the flood, and asks nothing",
    published: "2026-06-08T18:30",
  },
  {
    id: "lamp",
    href: "#brief-lamp",
    title: "Somebody has painted the lamp at the end of the wall. It wasn’t the harbour",
    published: "2026-06-08T12:10",
  },
];

/** The page with all of them, or `null`. The newest eight stand here then, and three on a phone. */
export const briefsHref: string | null = "#briefs";

/** How many pieces have come out since `now`, if your server knows it already. The page asks again by itself. */
export const fresh = 0;
