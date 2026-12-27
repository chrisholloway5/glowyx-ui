import { Link } from "glowyx-ui";
import type { ReactNode } from "react";
import { paper } from "@/content/paper";
import { isPretend, sampleMail } from "@/lib/server";

/** What people read. */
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
    const often = mails === 1 ? "1 mail in four weeks" : `${mails} mails in four weeks`;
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
  failed: "That didn’t work, and your address is still here. Try once more.",
  /** When a link in a mail has to be pressed first. */
  confirm: (email: ReactNode): ReactNode => (
    <>
      Now press the link that we have just sent to {email}.
      {isPretend && (
        <>
          {" "}
          <Link href={sampleMail}>Here is the mail</Link> that would come.
        </>
      )}
    </>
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
  notSaved: "That didn’t work, and your choice is still here. Try once more.",
  stop: "Stop all letters",
  stopped: "All letters have been stopped.",
  /** It goes by itself once lib/server.ts plays no server any more. */
  sample: isPretend ? "This is a sample: nothing was sent." : "",
};

/** The language of the weekdays. */
export const locale: string = paper.locale;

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

/** They stand in content/newsletters.ts. */
export const letters: readonly Letter[] = [];

/** The page about what happens to addresses, or `null`. */
export const privacyHref: string | null = null;
