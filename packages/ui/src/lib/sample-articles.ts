import type { Article, Author, Topic } from "./article-data.js";

/**
 * Twelve invented articles about looking after boats, tools and gardens, so that every blog template
 * is seen with the same uneven text: titles of three to eighteen words, summaries of one line and of
 * four, two written on one day, one by two people, one without a picture, a film and a sound without
 * words to count. Data only. A template that is copied brings what it shows in a file of its own.
 */

/** A scene of Sample Pictures, which stands in for a photograph. */
export type SampleScene =
  "hills" | "harbour" | "studio" | "table" | "street" | "workshop" | "room" | "object";

export interface SampleArticle extends Article {
  /** Drawn in place of `picture`. Without it the article has none. */
  scene?: SampleScene | undefined;
}

const topic = (id: string, name: string): Topic => ({ id, name, href: `#topic-${id}` });

export const sampleTopics = {
  boats: topic("boats", "Boats"),
  tools: topic("tools", "Tools"),
  wood: topic("wood", "Wood"),
  gardens: topic("gardens", "Gardens"),
  yard: topic("yard", "House and yard"),
} as const satisfies Record<string, Topic>;

export const sampleAuthors = {
  ines: {
    id: "ines",
    name: "Ines",
    role: "Repairs boats",
    text: "Ines has mended wooden boats for twenty years, most of them older than she is. She writes down what went wrong, because that is the part nobody else tells you.",
    href: "#author-ines",
    links: [{ label: "Workshop", href: "#workshop" }],
  },
  marta: {
    id: "marta",
    name: "Marta",
    role: "Master boatbuilder",
    text: "Marta builds rowing boats and checks what we print about them.",
    href: "#author-marta",
  },
  tomas: {
    id: "tomas",
    name: "Tomas",
    role: "Gardener",
    href: "#author-tomas",
  },
} as const satisfies Record<string, Author>;

const { boats, tools, wood, gardens, yard } = sampleTopics;
const { ines, marta, tomas } = sampleAuthors;

const barn = (part: number) => ({ id: "barn", title: "The boat in the barn", part, parts: 5 });

/** The newest first. */
export const sampleArticles: readonly SampleArticle[] = [
  {
    id: "two-new-planks",
    href: "#two-new-planks",
    title: "Two new planks",
    summary:
      "Larch, a steam box made of drainpipe, and four minutes to bend each plank before it is stiff again.",
    topics: [boats, wood],
    authors: [ines, marta],
    // Late in the evening: already the next day further east.
    published: "2026-04-09T21:30:00Z",
    words: 1840,
    scene: "workshop",
    series: barn(4),
  },
  {
    id: "drying-a-hull",
    href: "#drying-a-hull",
    title:
      "Drying a hull slowly enough that nothing splits, and what the long wait teaches you about old wood",
    summary:
      "A boat that has stood dry for thirty years needs water before it needs anything else, and then it needs to lose that water again. We weighed one loose board every Sunday from October to February. The numbers are all here, with the two weeks in which we lost patience and paid for it.",
    topics: [boats, wood],
    authors: [ines],
    published: "2026-03-15",
    updated: "2026-04-02",
    words: 2530,
    scene: "room",
    series: barn(3),
  },
  {
    id: "forty-coats-of-paint",
    href: "#forty-coats-of-paint",
    title: "What forty coats of paint were hiding",
    summary: "Under the green was blue, and under the blue was the reason for the green.",
    topics: [boats],
    authors: [ines],
    published: "2026-03-08",
    words: 1290,
    scene: "object",
    series: barn(2),
  },
  {
    id: "thirty-years",
    href: "#thirty-years",
    title: "A boat that waited thirty years",
    summary:
      "She stood behind a hay cart with her name still on the stern. How to tell in one afternoon whether an old rowing boat is worth a winter of your life.",
    topics: [boats, wood],
    authors: [ines],
    published: "2026-03-01",
    updated: "2026-03-01",
    words: 2070,
    scene: "harbour",
    featured: true,
    series: barn(1),
  },
  {
    id: "end-of-winter",
    href: "#end-of-winter",
    title:
      "The shed at the end of winter: a list for one dry weekend in February, before everything grows",
    summary:
      "Twelve small jobs in the order in which they stop you from doing the next one, beginning with the door.",
    topics: [yard, gardens, tools],
    authors: [tomas],
    published: "2026-02-07",
    words: 980,
    scene: "hills",
  },
  {
    id: "sharpening-a-chisel",
    href: "#sharpening-a-chisel",
    title: "Sharpening a chisel without a guide",
    summary:
      "Two stones, a strip of leather and a felt pen. The pen is what makes it work: it shows you where the stone has been.",
    topics: [tools],
    authors: [ines],
    published: "2026-01-18",
    words: 760,
    scene: "table",
  },
  {
    id: "sound-of-a-plane",
    href: "#sound-of-a-plane",
    title: "The sound of a plane that is set right",
    summary: "Six recordings, from a chatter to a whisper, and what to turn between them.",
    topics: [tools, wood],
    authors: [ines],
    // The same day as the next: they stay in this order.
    published: "2025-11-23",
    kind: "sound",
    scene: "studio",
  },
  {
    id: "handle-for-a-spade",
    href: "#handle-for-a-spade",
    title: "A handle for an old spade",
    summary: "Ash, split and not sawn. It takes an hour, and the spade has another fifty years.",
    topics: [tools, wood, gardens],
    authors: [ines],
    published: "2025-11-23",
    words: 1120,
  },
  {
    id: "sticking-drawer",
    href: "#sticking-drawer",
    title: "Why the drawer sticks in August",
    summary:
      "Wood drinks. A drawer that runs well in January has no room left by the end of summer. Before you reach for the plane, wait for a dry week and mark where it rubs.",
    topics: [wood],
    authors: [ines],
    published: "2025-08-17",
    words: 640,
    scene: "room",
  },
  {
    id: "pruning-an-apple-tree",
    href: "#pruning-an-apple-tree",
    title: "Pruning an apple tree that nobody has touched for years",
    summary:
      "Take a third, then stop, however much is left to do. The film shows the same tree in three winters.",
    topics: [gardens],
    authors: [tomas],
    published: "2025-01-26",
    kind: "film",
    scene: "hills",
  },
  {
    id: "three-knots",
    href: "#three-knots",
    title: "Three knots worth an evening",
    summary: "One that holds, one that slides and one that comes undone when you want it to.",
    topics: [boats],
    authors: [ines],
    published: "2024-09-14",
    words: 410,
    scene: "harbour",
  },
  {
    id: "compost",
    href: "#compost",
    title: "Compost in a yard of four square metres",
    summary:
      "It doesn't smell if it isn't wet, and it isn't wet if half of what goes in is brown: leaves, torn cardboard, last year's stalks. A bin with a lid, a fork and a corner in the shade are all it takes. After ten months there was enough for every pot we have.",
    topics: [gardens, yard],
    authors: [tomas],
    published: "2024-05-05",
    words: 890,
    scene: "street",
  },
];
