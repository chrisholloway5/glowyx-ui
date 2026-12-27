import { paper } from "./paper";

/*
 * The words that the pages of this site have of their own. Those of the parts from Glowyx UI stand beside them,
 * in components/<part>/<part>-data.tsx or <part>-words.ts.
 */

export const front = {
  /** Above the title of the cover, for a piece that belongs to no series. */
  cover: "On the cover",
  title: `Today in ${paper.name}`,
  read: "Read it",
  letters: "Letters by mail",
  search: "Search",
};

export const article = {
  /** Above news of a story that goes on. */
  updates: "What has changed",
  /** What comes on paper below the text. */
  printed: (name: string, address: string) => `From ${name}. ${address}`,
  /** Above the title of the one before and the one after, in a series. */
  part: (part: number) => `Part ${part}`,
};

export const topic = {
  /** The way to a page of a subject, for a screen reader: the first is in the trail. */
  trail: "Subjects",
  follow:
    "Everything new on this subject comes with the feed. The Sunday letter has the best of all of them.",
  letter: "The Sunday letter",
  feed: (name: string) => `${name} as a feed`,
  /** For a search engine, from the second page of a subject on. */
  page: (name: string, page: number) => `${name}, page ${page}`,
  older: (name: string, page: number) =>
    `${name}: the older pieces, page ${page}, with the day of each and how long it takes.`,
};

export const briefs = {
  title: "In brief",
  text: "News of a line or three. What becomes more than that gets a piece of its own.",
  none: "Nothing yet.",
};

export const letters = {
  title: "Letters by mail",
  sent: "Those that went out",
  sentText: "The latest of the Sunday letters. Read one before you leave us your address.",
  number: (number: number) => `Number ${number}`,
  from: (name: string) => `From ${name}`,
  mail: "The same as a mail",
  before: "The one before",
  after: "The one after",
  /** Beside the form below a letter. */
  often: "Once a month",
  length: "Five minutes",
};

export const archive = {
  text: "Everything since the first issue, in the order it came out. We take nothing down. Where we were wrong, the piece says so at its foot.",
  /** What to say of a year in which nothing came out. Without a word here it isn't mentioned. */
  gaps: { "2020": "Nothing came out. The harbour stood in our printing room." },
};

export const about = {
  title: "Who makes it",
  text: `Five people at three tables, and three more who send us something when they feel like it. ${paper.name} has come out six times a year since ${paper.since}, but for one.`,
  people: "Those who write",
  left: "Wrote here until",
  corrections: "What we put right",
  correctionsText:
    "A mistake is put right where it stands, with the day, and is listed here. The newest is first.",
  noCorrections: "Nothing yet. If you find something, write to us.",
  imprint: "Who answers for it",
  editor: "Editor",
};

/** At the foot of every page. The first parts of content/about.md stand between these, by their own titles. */
export const foot = {
  masthead: "Who makes it",
  corrections: "Corrections",
  /** Behind the latest mistake. */
  corrected: "Read it as it is now",
  letter: "Three pieces and a photo, on the first Sunday of the month.",
  /** Left out once that day has gone by. */
  next: (number: number, day: string) => `Number ${number} goes out on ${day}.`,
  imprint: "Imprint",
  feed: "Everything as a feed",
};

/** For a browser that runs no scripts, in place of a form that can't send there. */
export const withoutScripts = {
  before: "This form needs JavaScript. Write to",
  after: "instead, and say which letters you would like.",
};

/** In the foot, for as long as this is a sample. */
export const sampleNote = `${paper.name}, its town and everybody in it are made up.`;

export const rights = `© ${paper.publisher.name}`;
