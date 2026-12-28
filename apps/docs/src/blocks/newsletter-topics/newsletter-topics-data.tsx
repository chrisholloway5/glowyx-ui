import type { ReactNode } from "react";

/** What people read. The magazine, its town and everybody in it are made up. */
export const text = {
  title: "Five letters, and you choose",
  description:
    "Each comes from the person who writes it, and each has an end. Look at what your month would be like before you sign.",
  /** Under the field: what you do with the address, and how one gets out again. */
  note: "For these letters alone. Each one has a link that ends it.",
};

export const labels = {
  legend: "Which letters would you like?",
  /** What they add up to in four weeks. `besides` has the words of those that come on no fixed day. */
  sum: (letters: number, mails: number, besides: readonly string[]) => {
    const chosen = letters === 1 ? "1 letter" : `${letters} letters`;
    const often = mails === 1 ? "1 email in four weeks" : `${mails} emails in four weeks`;
    if (mails === 0)
      return besides.length > 0
        ? `${chosen}: ${besides.join(", and ")}.`
        : `${chosen}, on no fixed day.`;
    return `${[`${chosen}, ${often}`, ...besides].join(", and ")}.`;
  },
  nothing: "Nothing chosen yet.",
  /** At the letters, for a press on the button with nothing chosen. */
  choose: "Choose at least one letter first.",
  email: "Your email address",
  /** Shows in the empty field what an address looks like. */
  example: "name@example.com",
  subscribe: "Send me these",
  empty: "Enter your email address.",
  invalid: "Check the address. It should look like name@example.com.",
  failed: "That didn't work, and your address is still here. Try once more.",
  /** When a link in a mail has to be pressed first. */
  confirm: (email: ReactNode): ReactNode => (
    <>Now press the link that we have just sent to {email}.</>
  ),
  /** When nothing more has to be done, or the address was on the list already. */
  done: (email: ReactNode): ReactNode => <>From now on they go to {email}.</>,
  wrong: "Not your address?",
  edit: "Change it",
  privacy: "Privacy",
  /** For somebody whose letters are known. */
  managing: (email: ReactNode): ReactNode => <>These go to {email}.</>,
  save: "Save",
  saved: "Saved.",
  /** For a change that didn't reach your server. */
  notSaved: "That didn't work, and your choice is still here. Try once more.",
  stop: "Stop all letters",
  stopped: "All letters have been stopped.",
  /** Take it out as soon as the form sends. */
  sample: "This is a sample: nothing was sent.",
};

/** The language of the weekdays. */
export const locale = "en-GB";

export interface Letter {
  /** It stands in a link that chooses it: `?letter=kitchen`. */
  id: string;
  name: string;
  /** What is in it, in a sentence. */
  text: string;
  /** How often it comes, in words. */
  rhythm: string;
  /** Its days in a month of four weeks, from 0 for the first Monday to 27 for the last Sunday. */
  days: readonly number[];
  /** What it adds to the sum, if it comes on no fixed day: "one whenever we were wrong". */
  besides?: string;
  /** The last one that went out, so that people see what they choose. */
  last?: { label: string; href: string };
  /** Why it can't be chosen now. */
  closed?: string;
}

/** The same weekday in each of the four weeks: 0 is Monday. */
const every = (...weekdays: number[]) =>
  [0, 7, 14, 21].flatMap((week) => weekdays.map((day) => week + day));

export const letters: readonly Letter[] = [
  {
    id: "sunday",
    name: "The Sunday letter",
    text: "Three pieces from the magazine, and a photo that didn't fit into it.",
    rhythm: "Every first Sunday of the month",
    days: [6],
    last: { label: "Read number 41", href: "#letter-41" },
  },
  {
    id: "kitchen",
    name: "Kitchen",
    text: "One thing to cook from what is cheap that week. By Noor Castell.",
    rhythm: "Every Thursday",
    days: every(3),
    last: { label: "Read the one on beans", href: "#letter-kitchen" },
  },
  {
    id: "harbour",
    name: "Harbour news",
    text: "Tide, ferry, road and quay, before seven in the morning.",
    rhythm: "Monday to Friday",
    days: every(0, 1, 2, 3, 4),
    last: { label: "Read today's", href: "#letter-harbour" },
  },
  {
    id: "puzzles",
    name: "Puzzles",
    text: "A crossword, and a knot to get out of.",
    rhythm: "Every Saturday",
    days: every(5),
    last: { label: "Try the last one", href: "#letter-puzzles" },
  },
  {
    id: "corrections",
    name: "Corrections",
    text: "What we got wrong, and how it really is.",
    rhythm: "Only when we were wrong",
    days: [],
    besides: "one whenever we were wrong",
    last: { label: "Read about the steam box", href: "#letter-corrections" },
  },
];

/** The page about what happens to addresses, or `null`. */
export const privacyHref: string | null = "#privacy";
