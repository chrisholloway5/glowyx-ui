import type { Article, Topic } from "glowyx-ui";
import type { ReactNode } from "react";
import { sampleNote } from "@/components/sample-note";
import { paper as own } from "@/content/paper";

export interface FooterLink {
  label: string;
  href: string;
}

/** What people read. */
export const text = {
  name: own.name,
  motto: own.motto,
  letterTitle: "The Sunday letter",
  letterText: "Three pieces and a photo, on the first Sunday of the month.",
  /** Under the field: what you do with the address. */
  letterNote: "For this letter alone. Each one has a link that ends it.",
  rights: `© ${own.publisher.name}`,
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
  failed: "That didn’t work, and your address is still here. Try once more.",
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
export const locale: string = own.locale;

/** Beside the name, or `null`. For somebody who has a subscription: "Your account". */
export const action: FooterLink | null = null;

/** As the page of a piece has it. Only this much of it is needed here. */
export type FooterPiece = Pick<Article, "id" | "href" | "title" | "published" | "topics">;

/**
 * The newest ones in any order, and one or two more than are shown: the piece that people have just read
 * isn't offered to them again, and the next one takes its place.
 */
export const pieces: readonly FooterPiece[] = [];

/** In the order of your header. */
export const topics: readonly Topic[] = [];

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
export const correction: Correction | null = null;

/** Whether the letter stands here. A page that has the field already does without. */
export const letter: boolean = true;

/** The page about what happens to addresses, or `null`. */
export const privacyHref: string | null = null;

export const legal: readonly FooterLink[] = [];
