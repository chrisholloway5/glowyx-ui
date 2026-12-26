import { type PlainDate, SamplePicture } from "glowyx-ui";
import type { ReactNode } from "react";
import { sampleNote } from "@/components/sample-note";

/** What people read. The magazine, its town and everybody in it are made up. */
export const text = {
  title: "Read one before you sign up",
  description:
    "The Sunday letter comes once a month, on the first Sunday, and takes five minutes. This is the last one, word for word.",
  /** Under the field: what you do with the address, and how one gets out again. */
  note: "For this letter alone. Each one has a link that ends it.",
};

export const labels = {
  /** The name of the letter, on the head of the sheet. */
  letter: "The Sunday letter",
  number: (number: number) => `Number ${number}`,
  /** The way from the sheet to the whole letter. */
  open: (number: number) => `Read number ${number} to the end`,
  earlier: "Earlier ones",
  /** Before the first one has gone out. */
  first: (day: string) => `The first letter goes out on ${day}. You can read it here then.`,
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
  privacy: "Privacy",
};

/** The language of the days. */
export const locale = "en-GB";

export interface SentLetter {
  number: number;
  subject: string;
  /** The day on which it went out. */
  sent: PlainDate;
  href: string;
}

/** The last one, with as much of its text as you like: the sheet shows the beginning. */
export interface LastLetter extends SentLetter {
  /** Who signs it. */
  from?: string;
  /** Its first paragraphs. Links in it aren't pressed here, so write it without. */
  paragraphs: readonly string[];
  /** A picture after the second paragraph. */
  picture?: ReactNode;
}
export const latest: LastLetter | null = {
  number: 41,
  subject: "A boat that has to drink first",
  sent: "2026-06-07",
  href: "#letter-41",
  from: "Ruth Ansbury",
  paragraphs: [
    "Good morning from Varrowby, where it rains sideways.",
    "On Friday the boat from the barn went back into the water. She leaked, as she should: a hull that has stood dry for eleven weeks has to drink before it closes. Ines sat in her with a bucket until half past six, and then came ashore and wrote it down. The paper is still damp.",
    "Noor has baked for the people who work nights. It is a loaf that can be left alone between two and six in the morning, which is more than can be said of most of us at that hour.",
    "And the letters on how to coil a rope have come to an end. There is a right way. It depends on the rope, and on who is watching.",
    "The photo below shows the crane on the east quay. It comes down in August, so look up while you can.",
  ],
  picture: <SamplePicture scene="harbour" label="" />,
};

/** Up to four before it, the newest first. */
export const earlier: readonly SentLetter[] = [
  { number: 40, subject: "Smoke, and rope by the metre", sent: "2026-05-03", href: "#letter-40" },
  {
    number: 39,
    subject: "How to do nothing to a boat for eleven weeks",
    sent: "2026-04-05",
    href: "#letter-39",
  },
  { number: 38, subject: "The chisel, and other promises", sent: "2026-03-01", href: "#letter-38" },
];

/** The day of the first one, for as long as there is none: it takes the place of the sheet. */
export const first: PlainDate | null = null;

/** The page about what happens to addresses, or `null`. */
export const privacyHref: string | null = "#privacy";
