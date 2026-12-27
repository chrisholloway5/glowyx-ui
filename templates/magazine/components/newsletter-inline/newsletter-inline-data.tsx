import type { PlainDate } from "glowyx-ui";
import type { ReactNode } from "react";
import { sampleNote } from "@/components/sample-note";
import { paper } from "@/content/paper";

/** What people read. */
export const text = {
  title: "One letter, on the first Sunday",
  description:
    "Three pieces from the magazine, and a photo that didn’t fit into it. No news, no offers, nothing that can’t wait until Monday.",
  /** Under the field: what you do with the address, and how one gets out again. */
  note: "For this letter alone. Each one has a link that ends it.",
};

export interface LetterRhythm {
  /** How often it comes. It is the first thing that people want to know, so it can't be left out. */
  often: string;
  /** How long it takes to read. */
  length?: string;
  /** The day of the next one. Change it with each letter, or leave it out. */
  next?: PlainDate;
}

export const rhythm: LetterRhythm = {
  often: "Once a month",
  length: "Five minutes",
  next: "2026-07-05",
};

export const labels = {
  /** What a screen reader hears before the day of the next letter. */
  next: "The next one:",
  email: "Your email address",
  /** Shows in the empty field what an address looks like. */
  example: "name@example.com",
  subscribe: "Send it to me",
  empty: "Enter your email address.",
  invalid: "Check the address. It should look like name@example.com.",
  failed: "That didn’t work, and your address is still here. Try once more.",
  /** When a link in a mail has to be pressed first. */
  confirm: (email: ReactNode): ReactNode => (
    <>Now press the link that we have just sent to {email}.</>
  ),
  /** When nothing more has to be done, or the address was on the list already. */
  done: (email: ReactNode): ReactNode => <>The next letter goes to {email}.</>,
  /** It goes by itself once lib/server.ts plays no server any more. */
  sample: sampleNote,
  wrong: "Not your address?",
  edit: "Change it",
  /** Under a box that has to be ticked, if you ask for `consent`. */
  consent: "Tick the box to go on.",
  privacy: "Privacy",
};

/** The language of the day. */
export const locale: string = paper.locale;

/** Lets people see what they agree to, or `null`. */
export const last: { label: string; href: string } | null = null;

/** The page about what happens to addresses, or `null`. */
export const privacyHref: string | null = null;
