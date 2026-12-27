import type { Testimonial } from "glowyx-ui";
import type { ReactNode } from "react";

/** A page of a project hands all of it over, as lib/projects.ts has read it. Only the small words stand here. */
export const text = {
  title: "",
  description: "",
};

export const labels = {
  /** The names of parts without a title, for a screen reader. */
  results: "What was measured",
  facts: "The facts",
  chapters: "On this page",
  /** Before the customer's name, for a screen reader. */
  customer: "Customer",
  /** Above the customer, until `sample: true` is deleted. */
  sample: "Sample",
  /** Between the role and the company below the quote. */
  separator: ", ",
  /** Above the two further stories. */
  more: "Go on to",
};

export { locale } from "@/content/words";

export const back: { label: string; href: string } | null = null;

export interface CaseCustomer {
  /** Left out for somebody who doesn't want to be named. Never put an invented one there. */
  name?: string;
  /** Who they are, in a few words: "A bakery in the north". */
  about: string;
  /** Their logo in one colour. An `img` has the name as its `alt`. */
  logo?: ReactNode;
  /** Writes the word Sample beside it. Delete this line when the story is a real one. */
  sample?: boolean;
}

export const customer: CaseCustomer = { about: "" };

export const picture: ReactNode = null;

export interface CaseResult {
  /** As people read it, with its unit: "−40%", "6 h", "3 of 4". It never wraps, so keep it short. */
  value: string;
  /** What was measured. */
  label: string;
  /** Against what, over what time, or who counted. Without it a figure is a claim. */
  basis: string;
}

/** One to three. */
export const results: readonly CaseResult[] = [];

export interface CaseFact {
  term: string;
  /** One line, or several. */
  value: string | readonly string[];
  href?: string;
}

/** What people compare by, and the names that they want to ring up. One without a value leaves no line. */
export const facts: readonly CaseFact[] = [];

export interface CaseChapter {
  /** Its place in the address: "/work/school-yard#what-came-of-it". Links to it are sent around, so keep it. */
  id: string;
  title: string;
  paragraphs: readonly ReactNode[];
  /** Stands large below the chapter. */
  quote?: Testimonial;
}

export const chapters: readonly CaseChapter[] = [];

export const pictures: readonly { picture: ReactNode; caption?: string }[] = [];

export const call: { title: string; text?: string; label: string; href: string } | null = null;

export interface FurtherCase {
  title: string;
  href: string;
  /** Whose it is, or who they are. */
  customer: string;
  picture?: ReactNode;
}

export const more: readonly FurtherCase[] = [];

export const paper: string | null = null;
