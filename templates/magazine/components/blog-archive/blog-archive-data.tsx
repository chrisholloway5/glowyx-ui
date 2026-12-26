import type { Article, Topic } from "glowyx-ui";

/** The magazine, its town and everybody in it are made up. */
export const text = {
  title: "The archive",
  description:
    "Everything since the first issue, in the order it came out. We take nothing down. Where we were wrong, the piece says so at its foot.",
};

export const labels = {
  /** The name of the list of years, for a screen reader. */
  years: "Years",
  /** The name of the field, and what stands in it as long as it is empty. */
  find: "Find in the titles",
  /** The same once `inside` leads to the words of the pieces. */
  findInside: "Find in all pieces",
  clearFind: "Clear the words",
  /** The name of the subjects to choose from, and the first of them. */
  topics: "Subjects",
  all: "All subjects",
  /** Beside a year, and above the list once somebody looks for something. */
  count: (count: number) => (count === 1 ? "1 piece" : `${count} pieces`),
  /** In place of the list. */
  none: "No title has these words. The text of a piece isn’t searched here.",
  noneInside: "No piece has these words.",
  /** While the words of the pieces are on their way, and when they didn't come. */
  opening: "Opening the pieces…",
  failed: "Only the titles were searched: the pieces themselves didn’t load.",
  retry: "Try again",
  /** Before the first piece, and for a subject without one. */
  empty: "Nothing has come out here yet.",
  /** Takes the words and the subject away. */
  clear: "Show everything",
};

/** The language of the dates. */
export const locale = "en-GB";

/**
 * The address of a file with what stands in the pieces, as `{ "two-new-planks": "The steam box is …" }`: all words
 * of each piece under its id. The search then finds them too, and shows the place. The browser asks for the file as
 * soon as somebody goes into the field, and never before. `null`: titles alone.
 */
export const inside: string | null = null;

/** An article as the other pages have it. Only this much of it is needed here. */
export type ArchivePiece = Pick<Article, "id" | "href" | "title" | "published" | "topics">;

const topic = (id: string, name: string): Topic => ({ id, name, href: `#topic-${id}` });
const boats = topic("boats", "Boats");
const workshop = topic("workshop", "Workshop");
const kitchen = topic("kitchen", "Kitchen");
const garden = topic("garden", "Garden");
const harbour = topic("harbour", "Harbour");
const people = topic("people", "People");
const books = topic("books", "Books");
const letters = topic("letters", "Letters");

/** The subjects to choose from, in the order of your header. */
export const topics: readonly Topic[] = [
  boats,
  workshop,
  kitchen,
  garden,
  harbour,
  people,
  books,
  letters,
];

/** What to say of a year without a piece, by its number. Without a word here it isn't mentioned. */
export const gaps: Readonly<Record<string, string>> = {
  "2020": "Nothing came out. The harbour stood in our printing room.",
};

/** One line of the sample. Yours come from your files or your CMS, with an address of their own each. */
const piece = (published: string, about: Topic, title: string): ArchivePiece => {
  const id = title
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-");
  return { id, href: `#${id}`, title, published, topics: [about] };
};

/** In any order: the page sorts them. */
export const pieces: readonly ArchivePiece[] = [
  piece("2026-06-08", harbour, "The ferry will stop here again, on Sundays"),
  piece("2026-06-05", boats, "Back in the water"),
  piece("2026-06-03", kitchen, "Bread for people who work nights"),
  piece("2026-06-01", letters, "You wrote: the right way to coil a rope"),
  piece("2026-05-27", people, "A repair shop that sends work away"),
  piece("2026-05-24", garden, "What to plant where the wind never stops"),
  piece("2026-05-19", harbour, "The crane comes down in August"),
  piece("2026-05-14", workshop, "Three kinds of oil, and which one stays sticky"),
  piece("2026-05-10", books, "A cookbook with no pictures and no patience"),
  piece("2026-05-03", kitchen, "Smoke, salt, and the mackerel in between"),
  piece("2026-04-23", people, "The last chandler on Weir Street"),
  piece("2026-04-09", boats, "Two new planks"),
  piece("2026-03-22", garden, "An allotment behind the gasworks"),
  piece("2026-03-15", boats, "Drying a hull slowly enough that nothing splits"),
  piece("2026-03-08", boats, "What forty coats of paint were hiding"),
  piece("2026-03-03", boats, "A boat that waited thirty years"),
  piece("2026-01-18", workshop, "Sharpening a chisel without a guide"),

  piece("2025-12-14", kitchen, "A pudding that is older than the house"),
  piece("2025-12-03", books, "Six books for somebody with cold hands"),
  piece("2025-11-23", workshop, "The sound of a plane that is set right"),
  piece("2025-11-23", workshop, "A handle for an old spade"),
  piece("2025-11-06", people, "She tunes the bells, and can’t stand music at dinner"),
  piece("2025-10-19", harbour, "Who owns the mud?"),
  piece("2025-10-02", letters, "You wrote: my grandfather’s knot has no name"),
  piece("2025-09-21", garden, "Leave the seed heads, and see who comes"),
  piece("2025-09-04", boats, "A boat in the kitchen"),
  piece("2025-08-17", workshop, "Why the drawer sticks in August"),
  piece("2025-07-27", kitchen, "Cold soup for a crew of nine"),
  piece("2025-07-06", harbour, "One day at the fish market, from three in the morning"),
  piece("2025-06-12", people, "The man who mends umbrellas for nothing"),
  piece("2025-05-18", garden, "Beans up the net that caught the herring"),
  piece("2025-04-20", boats, "What the tide brings to a workshop"),
  piece("2025-03-09", books, "A manual from 1911 that still works"),
  piece("2025-01-26", garden, "Pruning an apple tree that nobody has touched for years"),

  piece("2024-12-08", harbour, "The lamp at the end of the wall is back"),
  piece("2024-10-20", kitchen, "Twelve jars against February"),
  piece("2024-10-06", people, "Forty years at the sewing machine, and never the same sail twice"),
  piece("2024-09-14", boats, "Three knots worth an evening"),
  piece("2024-08-25", letters, "You wrote: nobody needs a workshop that tidy"),
  piece("2024-08-04", garden, "Water less, and earlier"),
  piece("2024-07-07", boats, "No two pairs of oars are alike"),
  piece("2024-06-16", workshop, "My last column: the tools I am giving away"),
  piece("2024-05-05", garden, "Compost in a yard of four square metres"),
  piece("2024-04-21", books, "The woman who drew every harbour from the air"),
  piece("2024-03-17", harbour, "Nobody wants the old net loft. We went in"),
  piece("2024-02-11", workshop, "Screws, nails, and when to take neither"),
  piece("2024-01-14", kitchen, "Onions first"),

  piece("2023-12-17", people, "A night shift in the ice house"),
  piece("2023-11-26", workshop, "Glue that lets go when you ask it to"),
  piece("2023-11-05", boats, "A winter cover from a lorry’s tarpaulin"),
  piece("2023-10-08", garden, "A hedge laid by three people in one Saturday"),
  piece("2023-09-17", kitchen, "What to do with forty kilos of plums"),
  piece("2023-08-20", harbour, "The regatta without an engine"),
  piece("2023-07-30", letters, "You wrote: on whistling in boatyards"),
  piece("2023-07-02", books, "Read this before you buy a house by the water"),
  piece("2023-06-11", boats, "She has a name. Don’t paint over it"),
  piece("2023-05-14", garden, "Salt in the soil, and what grows all the same"),
  piece("2023-04-16", people, "The postwoman who knows every dog"),
  piece("2023-03-12", workshop, "How flat is flat?"),
  piece("2023-02-05", letters, "From today a letter, on the first Sunday"),
  piece("2023-01-15", kitchen, "Soup from what is left on the board"),

  piece("2022-12-11", boats, "Ice on the slip"),
  piece("2022-11-20", workshop, "The saw that belonged to three joiners"),
  piece("2022-10-30", people, "A clockmaker without a watch"),
  piece("2022-10-09", garden, "Moving a tree that is older than you"),
  piece("2022-09-18", harbour, "The dredger works at night. We stayed up"),
  piece("2022-08-21", kitchen, "A stove on two bricks"),
  piece("2022-07-24", boats, "Learning to scull at sixty"),
  piece("2022-07-03", books, "Nineteen pages on tar"),
  piece("2022-06-05", letters, "You wrote: what the wall is really for"),
  piece("2022-05-15", workshop, "Linseed oil, slowly"),
  piece("2022-04-10", garden, "Potatoes in old sails"),
  piece("2022-03-06", harbour, "The chart is wrong, and everybody knows where"),
  piece("2022-01-30", people, "Her father built the boats. She sells the wood"),

  piece("2021-12-05", kitchen, "Fish on a Monday"),
  piece("2021-11-14", boats, "How I learnt to trust a clamp"),
  piece("2021-10-10", workshop, "The first thing I ever broke"),
  piece("2021-09-12", harbour, "After the flood: what dried, and what didn’t"),
  piece("2021-08-15", garden, "The garden below the line of the flood"),
  piece("2021-07-18", people, "Eleven people who carried the paper upstairs"),
  piece("2021-05-23", workshop, "Drying tools, one by one"),
  piece("2021-04-25", kitchen, "Cooking on one ring for five months"),
  piece("2021-03-21", letters, "You wrote: we thought you were gone"),
  piece("2021-03-07", harbour, "We are back"),

  piece("2019-12-15", harbour, "The highest water that anybody remembers"),
  piece("2019-11-24", kitchen, "Apples that keep until Easter"),
  piece("2019-10-27", boats, "The yard that builds one a year"),
  piece("2019-09-29", people, "He has painted the same gate since school"),
  piece("2019-09-01", garden, "Figs on a north wall"),
  piece("2019-08-04", workshop, "A drawer without a nail"),
  piece("2019-07-14", letters, "You wrote: leave the gulls alone"),
  piece("2019-06-23", boats, "Caulking, or how to listen to a seam"),
  piece("2019-05-26", books, "A hundred years of tide tables"),
  piece("2019-04-28", harbour, "The bridge that opens for one man"),
  piece("2019-03-24", workshop, "Buy the old one"),
  piece("2019-01-01", kitchen, "Salt cod, begun two days ago"),

  piece("2018-12-09", people, "The last lamplighter was a woman"),
  piece("2018-11-18", workshop, "A bench that fits your height"),
  piece("2018-10-21", garden, "What the old orchard was called"),
  piece("2018-09-23", boats, "Eleven hours in a dinghy for two"),
  piece("2018-08-26", harbour, "Crab pots, counted"),
  piece("2018-07-29", kitchen, "Lunch for the lock keeper"),
  piece("2018-07-01", letters, "You wrote: the smell of the rope walk"),
  piece("2018-05-27", garden, "Nettles are a crop"),
  piece("2018-04-29", workshop, "Files, and how to keep them hungry"),
  piece("2018-03-25", books, "A dictionary of knots, read in bed"),
  piece("2018-01-21", people, "Two sisters, one forge"),

  piece("2017-12-10", kitchen, "The oven that heats the school"),
  piece("2017-11-12", harbour, "Fog signals, and who still hears them"),
  piece("2017-10-15", workshop, "Rust is a slow fire"),
  piece("2017-09-17", boats, "A keel from two railway sleepers"),
  piece("2017-08-20", people, "The ferryman’s day off"),
  piece("2017-07-23", garden, "Roses that take the wind"),
  piece("2017-06-25", letters, "You wrote: it’s a slip, not a ramp"),
  piece("2017-05-28", kitchen, "Rhubarb, and what it did for sailors"),
  piece("2017-04-30", harbour, "The ferry stops stopping here"),
  piece("2017-03-26", books, "Our harbour in nine novels"),
  piece("2017-02-19", workshop, "Why your chisel is dull"),
  piece("2017-01-15", boats, "Planks from a storm"),

  piece("2016-12-11", people, "The woman who buys back the boats she sold"),
  piece("2016-11-13", harbour, "A crane with a house number"),
  piece("2016-10-16", kitchen, "Cabbage from the railway bank"),
  piece("2016-09-18", kitchen, "Herring in eleven ways, nine of them good"),
  piece("2016-08-21", boats, "How to tell a good boat from the quay"),
  piece("2016-07-17", workshop, "One knife, kept sharp"),
  piece("2016-06-19", letters, "You wrote, and we have only just begun"),
  piece("2016-05-15", harbour, "Who paints the numbers on the wall"),
  piece("2016-04-17", people, "The net mender’s hands"),
  piece("2016-03-13", harbour, "Why this town needs a magazine"),
];
