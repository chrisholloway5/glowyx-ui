import type { Article, Topic } from "glowyx-ui";
import type { ReactNode } from "react";
import { sampleNote } from "@/components/sample-note";

export interface FooterLink {
  label: string;
  href: string;
}

/** What people read. The magazine, its town and everybody in it are made up. */
export const text = {
  name: "Varrowby",
  motto: "Things made, mended and kept",
  letterTitle: "The Sunday letter",
  letterText:
    "Three pieces and a photo, on the first Sunday of the month. Number 42 goes out on 5 July.",
  /** Under the field: what you do with the address. */
  letterNote: "For this letter alone. Each one has a link that ends it.",
  rights: "© 2026 Varrowby",
};

export const labels = {
  /** The name of the part with all links, for a screen reader. */
  links: "Footer",
  /** What a screen reader hears after the name of the paper. */
  home: "Front page",
  newest: "Just out",
  topics: "Subjects",
  paper: "The magazine",
  /** Before the latest mistake that was put right. */
  putRight: "Put right",
  /** The words of the letter's form. */
  email: "Your email address",
  example: "name@example.com",
  subscribe: "Send it to me",
  empty: "Enter your email address.",
  invalid: "Check the address. It should look like name@example.com.",
  failed: "That didn't work, and your address is still here. Try once more.",
  /** When a link in a mail has to be pressed first. */
  confirm: (email: ReactNode): ReactNode => (
    <>Look into your mail: the link that we sent to {email} makes it certain.</>
  ),
  /** When nothing more has to be done, or the address was on the list already. */
  done: (email: ReactNode): ReactNode => <>The next letter goes to {email}.</>,
  /** It goes by itself once lib/server.ts plays no server any more. */
  sample: sampleNote,
  wrong: "Not your address?",
  edit: "Change it",
  privacy: "Privacy",
};

/** The language of the dates. */
export const locale = "en-GB";

/** Beside the name, or `null`. For somebody who has a subscription: "Your account". */
export const action: FooterLink | null = { label: "Subscribe", href: "#subscribe" };

const topic = (id: string, name: string): Topic => ({ id, name, href: `#${id}` });
const boats = topic("boats", "Boats");
const kitchen = topic("kitchen", "Kitchen");
const garden = topic("garden", "Garden");
const harbour = topic("harbour", "Harbour");
const people = topic("people", "People");
const letters = topic("letters", "Letters");

/** As the page of a piece has it. Only this much of it is needed here. */
export type FooterPiece = Pick<Article, "id" | "href" | "title" | "published" | "topics">;

/**
 * The newest ones in any order, and one or two more than are shown: the piece that people have just read
 * isn't offered to them again, and the next one takes its place.
 */
export const pieces: readonly FooterPiece[] = [
  {
    id: "ferry",
    href: "#ferry",
    title: "The ferry will stop here again, on Sundays",
    published: "2026-06-08",
    topics: [harbour],
  },
  {
    id: "back-in-the-water",
    href: "#back-in-the-water",
    title: "Back in the water",
    published: "2026-06-05",
    topics: [boats],
  },
  {
    id: "bread",
    href: "#bread",
    title: "Bread for people who work nights",
    published: "2026-06-03",
    topics: [kitchen],
  },
  {
    id: "coil",
    href: "#coil",
    title: "You wrote: the right way to coil a rope",
    published: "2026-06-01",
    topics: [letters],
  },
  {
    id: "repair-shop",
    href: "#repair-shop",
    title: "A repair shop that sends work away",
    published: "2026-05-27",
    topics: [people],
  },
  {
    id: "wind",
    href: "#wind",
    title: "What to plant where the wind never stops",
    published: "2026-05-24",
    topics: [garden],
  },
];

/** In the order of your header. */
export const topics: readonly Topic[] = [
  boats,
  topic("workshop", "Workshop"),
  kitchen,
  garden,
  harbour,
  people,
  topic("books", "Books"),
  letters,
];

/**
 * The pages by which readers judge a paper. The first two have no question mark on purpose: in many
 * countries a paper has to say who answers for it, and everywhere people want to know whether mistakes are put right.
 */
export interface PaperLinks {
  masthead: FooterLink;
  corrections: FooterLink;
  more?: readonly FooterLink[];
}
export const paper: PaperLinks = {
  masthead: { label: "Who makes it", href: "#masthead" },
  corrections: { label: "Corrections", href: "#corrections" },
  more: [
    { label: "How we work", href: "#about" },
    { label: "Tell us something", href: "#tips" },
    { label: "The archive", href: "#archive" },
  ],
};

export interface Correction {
  /** The day on which it was put right. */
  date: string;
  /** What was wrong, and what is right. */
  text: string;
  /** The way to the piece that it was in. */
  link?: FooterLink;
}
/** The latest one, or `null` while there is none. */
export const correction: Correction | null = {
  date: "2026-05-28",
  text: "“Two new planks” ran the steam box at 80 °C. It needs 100, or the larch breaks. Marta had told us so.",
  link: { label: "Read it as it is now", href: "#two-new-planks" },
};

/** Whether the letter stands here. A page that has the field already does without. */
export const letter: boolean = true;

/** The page about what happens to addresses, or `null`. */
export const privacyHref: string | null = "#privacy";

export const legal: readonly FooterLink[] = [
  { label: "Terms", href: "#terms" },
  { label: "Privacy", href: "#privacy" },
  { label: "Imprint", href: "#imprint" },
  { label: "Everything as a feed", href: "#feed" },
];
