import type { PlainDate } from "glowyx-ui";
import type { ReactNode } from "react";
import { pages, storyPages } from "@/content/site";

export const text = {
  title: "The next one comes to you",
  description: "What is new, whom it helps, and what you have to do yourself, if anything.",
  /** Under the field: what you do with the address, and how one gets out again. */
  note: "For this alone. Each mail has a link that ends it.",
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
  often: "One mail with each release",
  length: "Two minutes",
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
  failed: "That didn't work, and your address is still here. Try once more.",
  /** When a link in a mail has to be pressed first. */
  confirm: (email: ReactNode): ReactNode => (
    <>Now press the link that we have just sent to {email}.</>
  ),
  /** When nothing more has to be done, or the address was on the list already. */
  done: (email: ReactNode): ReactNode => <>The next one goes to {email}.</>,
  /** Take it out as soon as the form sends. */
  sample: "This is a sample: nothing was sent.",
  wrong: "Not your address?",
  edit: "Change it",
  /** Under a box that has to be ticked, if you ask for `consent`. */
  consent: "Tick the box to go on.",
  privacy: "Privacy",
};

/** The language of the day. */
export const locale = "en-US";

/** Lets people see what they agree to, or `null`. */
export const last: { label: string; href: string } | null = {
  label: "See how one reads",
  href: storyPages["one-number"].href,
};

/** The page about what happens to addresses, or `null`. */
export const privacyHref: string | null = pages.privacy.href;
