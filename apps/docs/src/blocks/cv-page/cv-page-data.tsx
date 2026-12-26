import type { ReactNode } from "react";

/** Ravi is made up, and so are the firms. An employer may be told by its trade. */
export const text = {
  name: "Ravi Pallikonda",
  trade: "Workshop manager",
  place: "Leeds, and an hour around it",
  summary:
    "I run workshops where people go home on time and things leave when they were promised. I learned the work at the machine, and that is still where you find me when something is late.",
};

/** What everybody may see. Telephone and address stand in `cv-page-private.ts`. */
export const email: string | null = "ravi@pallikonda.example";
export const site: string | null = "https://pallikonda.example";

/** A small square picture, or `null`. In many countries an application is better without one. */
export const portrait: ReactNode = null;

export const labels = {
  print: "Print or save as PDF",
  /** Saves a file that a phone puts among its contacts. */
  save: "Save contact",
  contact: "Ways to write",
  posts: "Work",
  /** Above the posts that have one line each. */
  earlier: "Before that",
  skills: "What I can do",
  languages: "Languages",
  training: "Training",
  papers: "Papers",
  references: "Ask others",
  /** Before the year in which something began that still goes on. */
  since: "Since",
  /** How long a post lasted, worked out from its months. */
  length: (years: number, months: number) =>
    [
      // The line may break between the two, and not after a number.
      years > 0 && `${years}\u00a0${years === 1 ? "year" : "years"}`,
      months > 0 && `${months}\u00a0${months === 1 ? "month" : "months"}`,
    ]
      .filter(Boolean)
      .join(" "),
  /** After the day until which a paper holds. */
  until: "until",
};

/** The language of the months. */
export const locale = "en-GB";

/** A month, such as `"2021-03"`. */
export type Month = `${number}-${number}`;

export interface CvPost {
  from: Month;
  /** The last month. Leave it out for a post that goes on. */
  to?: Month;
  role: string;
  /** The employer, or what kind of firm it is. */
  firm: string;
  place?: string;
  /** Two to four sentences on what came of it, with numbers where you have them. */
  results?: readonly string[];
}

/** A time without a post, in one line. */
export interface CvGap {
  from: Month;
  to: Month;
  gap: string;
}

/** The newest first. */
export const posts: readonly (CvPost | CvGap)[] = [
  {
    from: "2021-03",
    role: "Workshop manager",
    firm: "A maker of stairs and railings with 24 people",
    place: "Leeds",
    results: [
      "Brought late deliveries from one in four down to one in thirty.",
      "Put both shifts on one board that everybody can read, and dropped the Monday meeting.",
      "No working day lost to an accident since May 2023.",
    ],
  },
  {
    from: "2020-03",
    to: "2021-02",
    gap: "At home with my father, who was ill.",
  },
  {
    from: "2015-09",
    to: "2020-02",
    role: "Shift lead",
    firm: "A bakery with 40 people",
    place: "Leeds",
    results: [
      "Led eleven people through the night, six nights a week.",
      "Changed the order of the ovens, which saved a fifth of the gas.",
    ],
  },
  {
    from: "2012-01",
    to: "2015-08",
    role: "Machine setter",
    firm: "A maker of door handles",
    place: "Bradford",
    results: [
      "Set up presses and mills of four makers, for runs from 50 to 80,000 pieces.",
      "Wrote the setting sheets that were still on the machines when I last came by.",
    ],
  },
  {
    from: "2009-09",
    to: "2011-12",
    role: "Maintenance fitter",
    firm: "A laundry for hospitals",
    place: "Leeds",
    results: ["Kept nine washing lines going, two of them older than I was."],
  },
];

/** Each with an example, and without a bar: nobody knows what 85% of a skill is. */
export const skills: readonly { name: string; example?: string }[] = [
  { name: "Planning shifts", example: "24 people in two shifts, six weeks ahead" },
  { name: "Setting up machines", example: "Saws, presses, mills and what feeds them" },
  { name: "Buying", example: "Steel and timber for 900,000 a year" },
  { name: "Teaching", example: "Eleven apprentices, ten of them still in the trade" },
];

/** The level as a word that says what it is good for. */
export const languages: readonly { name: string; level: string }[] = [
  { name: "English", level: "Fluent" },
  { name: "Telugu", level: "First language" },
  { name: "German", level: "Enough for suppliers" },
];

export const training: readonly { year: number; name: string; at?: string }[] = [
  { year: 2019, name: "Certificate for production leads", at: "evening college, two years" },
  { year: 2009, name: "Apprenticeship as a fitter", at: "three years, with merit" },
];

/** Licences and certificates, with the month until which they hold. */
export const papers: readonly { name: string; until?: Month }[] = [
  { name: "First aid at work", until: "2028-04" },
  { name: "Forklift licence" },
];

/** Who else may be asked, or `null`. Ask them before you write their names on a page for everybody. */
export const references: ReactNode =
  "Two people I have worked for will tell you how it was. I give you their names once we have talked.";
