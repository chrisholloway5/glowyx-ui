import { type Question, SamplePortrait } from "glowyx-ui";
import type { ReactNode } from "react";

export interface Colleague {
  /** One sentence: who they are, and that they answer themselves. */
  title: string;
  text?: string;
  /** Fills a square: an `img` with an empty `alt`, as the name stands beside it. */
  picture?: ReactNode;
  /** When they are there. An `OpeningHours` does as well, and knows whether that is now. */
  hours?: ReactNode;
  action: { label: string; href: string };
}

export const text = {
  title: "Before you hand us your books",
  description: "What people ask us in the first talk, answered as we do there.",
};

/** The person beside the questions, or `null`. A real one, with their own picture. */
export const colleague: Colleague | null = {
  title: "Ask Marta",
  text: "She has kept the books of small firms for sixteen years, and reads every message herself.",
  picture: <SamplePortrait seed={9} crop="bust" />,
  hours: "Monday to Friday, 9 to 17",
  action: { label: "Write to Marta", href: "#write" },
};

/**
 * Five to twelve. An answer begins with the answer. It is a text, where an empty line begins a new
 * paragraph, or paragraphs, lists and links of yours. The `id` stands in the address of a question.
 */
export const questions: readonly Question[] = [
  {
    id: "middle-of-the-year",
    question: "Can we change to you in the middle of the year?",
    answer:
      "Yes, at the start of any month. We take over the open entries from whoever kept your books so far, and you sign one letter that lets us ask them.",
  },
  {
    id: "receipts",
    question: "How do our receipts get to you?",
    answer:
      "As photos, as files or in an envelope, whatever costs you least. Most people take a picture at the till and forget about it. We tell you once a week what is missing.",
  },
  {
    id: "price",
    question: "What does it cost?",
    answer:
      "Between €90 and €340 a month for firms of up to ten people. It goes by the number of entries, not by your turnover, and you get the figure in writing after the first talk.",
  },
  {
    id: "tax-return",
    question: "Do you do the tax return as well?",
    answer:
      "No, a tax adviser does. We hand them a finished year, which makes their bill smaller. If you have none, we name three we like to work with, and earn nothing by it.",
  },
  {
    id: "who-sees",
    question: "Who sees our figures?",
    answer:
      "Marta, and Piet when she is away. Nobody else. The files lie on a server in Rotterdam, and you can fetch all of them yourself at any hour.",
  },
  {
    id: "mistake",
    question: "What if you make a mistake?",
    answer:
      "Then we mend it, and pay what it cost you. We are insured for it. It has happened twice in nine years, both times with a date.",
  },
  {
    id: "leave",
    question: "How do we leave again?",
    answer:
      "With a message, by the end of any month. You get your books as files that every other office can read, and we answer their questions for free.",
  },
];
