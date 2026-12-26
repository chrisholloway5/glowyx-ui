import type { PlainDate } from "glowyx-ui";

/** The joiner and the notes are made up. */
export const text = {
  title: "Notes from the workshop",
  description: "What went wrong, mostly, and what the wood had to say about it.",
};

/** For `look="ranked"`: what was counted, and since when. Without it a ranking means nothing. */
export const period = "Read most since the first of August";

/** Below the notes, or `null`. */
export const more: { label: string; href: string } | null = {
  label: "All 62 notes",
  href: "#notes",
};

export const labels = {
  new: "New",
  /** Beside the date. */
  minutes: (count: number) => `${count} min`,
  /** Behind the title of a note that is on another site. */
  site: (name: string) => `on ${name}`,
  /** In place of the list, as long as there is no note. */
  none: "Nothing here yet. The first one is being written.",
};

/** The language of the dates. */
export const locale = "en-US";

export interface Note {
  title: string;
  href: string;
  date: PlainDate;
  /** One sentence. */
  summary?: string;
  /** How long it takes to read. `readingMinutes(text)` works it out. */
  minutes?: number;
  /** Set it by what you know of the reader, or for a few days, and never on every note. */
  isNew?: boolean;
  /** The name of the other site, for a note that isn't on yours. */
  site?: string;
  /** The language of the note, where it isn't that of the page: "nl". */
  lang?: string;
}
/** The newest first, or for `look="ranked"` the most read. */
export const notes: readonly Note[] = [
  {
    title: "Why the drawer sticks in August",
    href: "#drawer",
    date: "2026-08-12",
    summary: "Wood drinks. Leave it two millimetres, and it forgives you until October.",
    minutes: 4,
    isNew: true,
  },
  {
    title: "A door is a wall that has changed its mind",
    href: "#door",
    date: "2026-07-28",
    summary: "On hanging the same door three times, and the hinge that was right all along.",
    minutes: 6,
  },
  {
    title: "Sharpen first",
    href: "#sharpen",
    date: "2026-07-03",
    summary: "Ten minutes at the stone save an hour at the bench. I have measured it twice.",
    minutes: 3,
  },
  {
    title: "The customer who wanted it ugly",
    href: "#ugly",
    date: "2026-06-14",
    summary: "There was a reason, and it was better than my drawing.",
    minutes: 5,
  },
  {
    title: "Glue is not an apology",
    href: "#glue",
    date: "2026-05-30",
    summary: "What to do when a joint is loose and the van comes at four.",
    minutes: 4,
  },
  {
    title: "Eleven benches, one winter",
    href: "https://harbour-notes.example/benches",
    date: "2026-05-09",
    summary: "I went back after a year to see what the salt had done to the oak.",
    minutes: 8,
    site: "harbour-notes.example",
  },
  {
    title: "Een tafel voor tien",
    href: "#tafel",
    date: "2026-04-18",
    summary: "Over een trap die te smal was, en een tafel die uit elkaar kon.",
    minutes: 5,
    lang: "nl",
  },
  {
    title: "What I charge, and why I say it first",
    href: "#price",
    date: "2026-03-22",
    summary: "The awkward sentence belongs at the start of a talk and not at its end.",
    minutes: 7,
  },
];
