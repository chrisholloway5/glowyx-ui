import { addressOf } from "./address";

/** What there is to choose from on the page of all works, in this order. The first word is that of the address. */
export const kinds = {
  posters: "Posters",
  books: "Books",
  signs: "Signs",
  maps: "Maps",
};
export type Kind = keyof typeof kinds;

export interface Picture {
  /** The file. For a picture of your own in public/work/: `addressOf("/work/boat.jpg")`. */
  src: string;
  /** The same picture in other widths, for phones, if you have them. */
  srcSet?: string;
  /** Its size in pixels. The place is kept until it arrives. */
  width: number;
  height: number;
  /** What it shows, for those who don't see it. */
  alt: string;
  /** What you want to say about it. */
  caption?: string;
  /** What stands there until it arrives: about its middle colour. */
  colour?: string;
}

/** One of the drawn pictures that come with this site. Each has three files, from 640 to 1680 pixels wide. */
const drawn = (
  name: string,
  height: number,
  colour: string,
  alt: string,
  caption?: string,
): Picture => {
  const file = (width: number) => addressOf(`/work/${name}-${width}.webp`);
  return {
    src: file(1680),
    srcSet: [640, 1120, 1680].map((width) => `${file(width)} ${width}w`).join(", "),
    width: 1680,
    height,
    alt,
    colour,
    ...(caption && { caption }),
  };
};

export interface Project {
  /** Its address: /work/low-water. Keep it when the title changes. */
  id: string;
  title: string;
  /** One of `kinds`, or several. */
  kinds: readonly Kind[];
  year: number;
  /** Two or three words on what it is, for the lists. */
  what: string;
  /** One or two sentences: at the top of its page, for a search engine, and for whoever is sent the link. */
  description: string;
  /** For the first page and the page of all works. */
  cover: Picture;
  /** Beside the text: for whom, what you did, how large, on what. The first stands on the printed sheet too. */
  facts: readonly { term: string; value: string }[];
  /** How it came about. */
  parts: readonly { title: string; text: string }[];
  /** Row by row, one picture or two. The first row stands above the text, so there is at least that one. */
  rows: readonly [Row, ...Row[]];
}
type Row = readonly [Picture] | readonly [Picture, Picture];

const may = drawn(
  "low-water/may",
  2100,
  "#62978f",
  "The poster for May: the letters M, A and Y stand half in the sea. Above the water they are dark, below it pale and swaying. A red sun goes down behind them.",
  "May. What is under water sways.",
);
const shelf = drawn(
  "nine-weathers/shelf",
  1120,
  "#a79783",
  "Four of the books on a shelf: Heat with red rings on yellow, Rain with slanting lines, Hail with white dots on black, and Wind with green waves.",
  "Four of the nine: heat, rain, hail and wind.",
);
const post = drawn(
  "slow-garden/post",
  2100,
  "#526c58",
  "A post in front of a hedge with three cream-coloured arms. Fern steps, 4 slow minutes. Lily pond, 8 slow minutes. The old oaks, 12 slow minutes. Each has the outline of a leaf.",
  "Each arm says how long it takes, at the pace of a child.",
);
const islands = drawn(
  "crossings/map",
  1210,
  "#757d7f",
  "A dark blue map with nine pale islands. Red, yellow, light blue and white lines run between them, and most meet at Ardrask.",
  "Nine islands, four boats, no distances.",
);
const cover = drawn(
  "night-oven/cover",
  2100,
  "#5f463c",
  "The book on a floury table. On its dark blue cover a round loaf hangs in the sky like a moon that is nearly full.",
  "A varnish that takes a wet cloth. Mine has been through eleven loaves.",
);
const three = drawn(
  "five-evenings/three",
  2100,
  "#8e9f8f",
  "The green poster for the third evening. Three strings run down it, each caught in all the places through which it swings, like a chain of bubbles.",
  "Three players, three strings.",
);

/** All works, the newest first. The menus, the pages, the sitemap and the numbers beside them follow this list. */
export const projects: readonly Project[] = [
  {
    id: "low-water",
    title: "Low Water",
    kinds: ["posters", "signs"],
    year: 2026,
    what: "Twelve posters and a board",
    description:
      "Twelve posters for a pool that the tide fills, one for each month, and the board at its gate.",
    cover: may,
    facts: [
      { term: "For", value: "Skerrow Sea Pool" },
      { term: "My part", value: "Idea, drawing, lettering, print" },
      { term: "Posters", value: "35 × 50 cm, screen print" },
      { term: "Board", value: "Enamel on steel, numbers to hang" },
    ],
    parts: [
      {
        title: "The question",
        text: "Skerrow Sea Pool has no pump. The tide fills it twice a day and takes the water back, every day at another hour. People came with towels and found wet stones. The pool wanted a timetable that somebody would hang up at home.",
      },
      {
        title: "What I made",
        text: "Twelve sheets, one for each month. On each, the sea stands a little higher or lower than on the one before, and the name of the month stands in it up to its waist. The hours of high water are in the small line below. At the gate, a board says the same in four numbers, which the lifeguard hangs up each morning.",
      },
      {
        title: "What came of it",
        text: "People buy one month and come back for the next to it, because the water line goes on there. And hardly anybody rings any more to ask whether the pool is in.",
      },
    ],
    rows: [
      [
        drawn(
          "low-water/wall",
          1120,
          "#979d97",
          "Three posters on a plaster wall: April, July and October. In each, the name of the month stands half in the water.",
          "April, July and October on the wall of the boathouse.",
        ),
      ],
      [
        may,
        drawn(
          "low-water/board",
          2100,
          "#8d9d8d",
          "A green board on two posts in front of the sea. Today the sea fills the pool. In at 07:20, out at 11:05, in at 19:43, out at 23:20.",
          "The board at the gate, on a day in May.",
        ),
      ],
      [
        drawn(
          "low-water/year",
          980,
          "#9ea6a3",
          "All twelve posters side by side in two rows. The edge of the water runs on from sheet to sheet as one long wave.",
          "Side by side, the twelve water lines are one wave.",
        ),
      ],
    ],
  },
  {
    id: "nine-weathers",
    title: "Nine Weathers",
    kinds: ["books"],
    year: 2025,
    what: "Nine book covers",
    description:
      "Covers for nine short novels that have nothing in common but the weather, each drawn with one kind of line.",
    cover: shelf,
    facts: [
      { term: "For", value: "Pellam & Rook, publishers" },
      { term: "My part", value: "Covers, type, all pages" },
      { term: "Size", value: "125 × 195 mm, 9 volumes" },
      { term: "Print", value: "Two colours each on uncoated board" },
    ],
    parts: [
      {
        title: "The question",
        text: "Nine short novels by nine writers. On a table in a bookshop they had to look like a family, and still each like nobody else. There was no money for nine illustrations.",
      },
      {
        title: "What I made",
        text: "Each cover has one colour of paper, one ink and one kind of line. Rain leans, fog thickens towards the ground, heat comes in rings. The drawing gets heavier towards the lower edge, where a hand holds the book. Inside, the same lines fill the page across from the first sentence.",
      },
      {
        title: "What came of it",
        text: "Most people buy the weather they were born in. Now readers write to ask for the one that is missing, and we are thinking about dew.",
      },
    ],
    rows: [
      [shelf],
      [
        drawn(
          "nine-weathers/covers",
          1680,
          "#c8c4bb",
          "All nine covers in three rows: Rain, Fog, Heat, Wind, Hail, Thunder, Drizzle, Frost and Snow.",
          "One paper, one ink and one kind of line for each.",
        ),
        drawn(
          "nine-weathers/pile",
          1340,
          "#aa7869",
          "The nine books in a pile, seen from their backs. Each back has a dashed line of its own between the title and the publisher’s name.",
          "In a pile they read like a forecast.",
        ),
      ],
      [
        drawn(
          "nine-weathers/rain",
          1150,
          "#98a2a5",
          "The book Rain, open. The left page is full of pale slanting lines on dark blue, and the first chapter begins on the right.",
          "The first page of Rain, by a window.",
        ),
      ],
    ],
  },
  {
    id: "slow-garden",
    title: "Slow Garden",
    kinds: ["signs", "maps"],
    year: 2025,
    what: "Signs and a map for a garden",
    description:
      "Signs and a folded map for a garden, which count in slow minutes and speak in leaves.",
    cover: post,
    facts: [
      { term: "For", value: "Hollinmere, a garden" },
      { term: "My part", value: "Walking, places, drawing, map" },
      { term: "Signs", value: "Enamel on steel" },
      { term: "Map", value: "60 × 40 cm, folds to 12 × 20 cm" },
    ],
    parts: [
      {
        title: "The question",
        text: "At the gate of Hollinmere everybody asks the same: how far is it? The old signs said it in metres. Visitors with a pram, a stick or somebody who is three don’t walk in metres.",
      },
      {
        title: "What I made",
        text: "I walked every path with my neighbour’s daughter, who was three then, and wrote down the minutes. The signs give them as slow minutes, and on the map it’s four of them from one dot to the next. Each place has the leaf that grows there, drawn as one shape, on the sign, on the map and at the foot of the tree.",
      },
      {
        title: "What came of it",
        text: "Children go ahead now, because they know which leaf comes next. The garden has asked for a thirteenth one, for the café.",
      },
    ],
    rows: [
      [
        drawn(
          "slow-garden/map",
          1210,
          "#b8a994",
          "The unfolded map on a wooden table. Pale paths wind past large leaves and a pond, with five numbered red dots along them.",
          "From one dot to the next: four slow minutes.",
        ),
      ],
      [
        post,
        drawn(
          "slow-garden/ginkgo",
          1680,
          "#65725b",
          "A green label in the soil with a fan-shaped leaf. Ginkgo, Ginkgo biloba. Older than flowers. Turns yellow in one night.",
          "At the foot of each tree there is one thing to know, and one to look forward to.",
        ),
      ],
      [
        drawn(
          "slow-garden/leaves",
          1260,
          "#889a88",
          "Twelve leaves in a grid of green and cream squares, among them beech, oak, ginkgo, fern, maple and a water lily.",
          "The twelve leaves. A child has to be able to tell them apart from ten steps away.",
        ),
      ],
    ],
  },
  {
    id: "ardrask-crossings",
    title: "Ardrask Crossings",
    kinds: ["maps", "signs"],
    year: 2024,
    what: "A map, a pier board and tickets",
    description:
      "A map for four boats between nine islands, the board on the pier, and tickets that match them.",
    cover: islands,
    facts: [
      { term: "For", value: "The boats of Ardrask" },
      { term: "My part", value: "Map, board, tickets" },
      { term: "Map", value: "120 × 80 cm on aluminium" },
      { term: "Tickets", value: "Nine islands, four colours" },
    ],
    parts: [
      {
        title: "The question",
        text: "The old chart showed nine islands to scale. It was right, and hardly anybody could read it, because where the boats go there is mostly water.",
      },
      {
        title: "What I made",
        text: "On the new map the islands keep their outlines and give up their distances. A boat is a line with a colour, and a line bends only by half a right angle. The board on the pier says the same in words. On a ticket stands the outline of the island, so somebody who can’t read our letters holds it against the map.",
      },
      {
        title: "What came of it",
        text: "The boats don’t leave any earlier. But people stand on the right side of the pier when they do. Somebody has put the map on a tea towel, which I learned from a photograph.",
      },
    ],
    rows: [
      [islands],
      [
        drawn(
          "crossings/pier",
          2100,
          "#777e80",
          "The board on the pier, in front of a calm sea: a large 3, then Little Skua, Holm Vane and Osk, and five boats with their hours. The one at 11:40 waits for wind.",
          "Pier 3. The boat at 11:40 waits for wind.",
        ),
        drawn(
          "crossings/tickets",
          1120,
          "#857b72",
          "Five tickets on dark blue, in red, white, yellow and light blue. Each has the name of an island and its outline.",
          "There and back, with the outline of where one is going.",
        ),
      ],
    ],
  },
  {
    id: "the-night-oven",
    title: "The Night Oven",
    kinds: ["books"],
    year: 2024,
    what: "A cookbook",
    description:
      "A book about bread for people who are awake at night, told by the clock and lit by a loaf.",
    cover,
    facts: [
      { term: "For", value: "Pellam & Rook, publishers" },
      { term: "My part", value: "Idea, drawing, type, all pages" },
      { term: "Size", value: "190 × 245 mm, 40 recipes" },
      { term: "Cover", value: "Board with a varnish to wipe" },
    ],
    parts: [
      {
        title: "The question",
        text: "A baker had written down forty breads that are made while all others sleep. It had to become a book that one can read at four in the morning, from two steps away, with flour on one’s hands.",
      },
      {
        title: "What I made",
        text: "The recipes go by the clock. On the left stands the hour, large enough to read from the oven, and on the right what to do now. Between the chapters a loaf goes through the phases of the moon. When it’s full, it’s time for breakfast.",
      },
      {
        title: "What came of it",
        text: "The baker works with it, which I hadn’t dared to hope. The page for 3:40 is said to be the dirtiest.",
      },
    ],
    rows: [
      [
        drawn(
          "night-oven/spread",
          1120,
          "#a4907c",
          "The book, open. On the left 3:40 stands above half a loaf in a night sky. On the right is a recipe with five steps, from 20:15 to 06:00.",
          "Bread for one who is awake.",
        ),
      ],
      [
        cover,
        drawn(
          "night-oven/phases",
          840,
          "#292834",
          "Seven loaves in a row against the night sky, from a thin crescent to the whole loaf and back.",
          "The paper inside the cover.",
        ),
      ],
    ],
  },
  {
    id: "five-evenings",
    title: "Five Evenings",
    kinds: ["posters"],
    year: 2023,
    what: "Five posters and a programme",
    description:
      "Posters for five concerts, with one player more on each evening and one string more on each sheet.",
    cover: three,
    facts: [
      { term: "For", value: "A festival for chamber music" },
      { term: "My part", value: "Idea, drawing, print" },
      { term: "Posters", value: "70 × 100 cm, 5 sheets" },
      { term: "Programme", value: "One strip, folded four times" },
    ],
    parts: [
      {
        title: "The question",
        text: "Five concerts in one week, and on each evening one player more than on the one before. The hall has five frames in its entrance and wanted one idea for all of them.",
      },
      {
        title: "What I made",
        text: "I drew what the eye makes of a string that sounds: all the places through which it swings, at once. The first poster has one string, the fifth has five. Each has its own ink, and all five share the cream of the paper.",
      },
      {
        title: "What came of it",
        text: "The programme shows the same five, folded to a strip that stands on a table by itself. The cellist has asked for the first sheet, and I have the fifth.",
      },
    ],
    rows: [
      [
        drawn(
          "five-evenings/wall",
          840,
          "#636272",
          "Five posters in a row on a dark wall, each lit from above: One in red, Two in yellow, Three in green, Four in blue and Five in violet.",
          "Five frames, one idea.",
        ),
      ],
      [
        three,
        drawn(
          "five-evenings/programme",
          1080,
          "#8a8383",
          "The programme stands on a table, folded like a fan. Each of its five sides is one of the posters, small.",
          "It stands by itself, which programmes seldom do.",
        ),
      ],
      [
        drawn(
          "five-evenings/string",
          1120,
          "#48658d",
          "Four strings on blue from close by, each a row of thin lines that swell and meet again.",
          "The fourth evening, from as close as a nose.",
        ),
      ],
    ],
  },
];

/** The desk, on the page about you. A photograph of you does as well. */
export const desk = drawn(
  "about/desk",
  1260,
  "#8f9a91",
  "A desk from above: a sheet with six small sketches, one of them ringed in red, a pencil, a steel ruler, strips of colour and a mug of tea.",
  "The desk, on a day when the third of six ideas was the right one.",
);
