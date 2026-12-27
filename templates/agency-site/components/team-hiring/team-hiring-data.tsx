import type { Person } from "glowyx-ui";
import type { ReactNode } from "react";
import { email } from "@/content/office";

/** Somebody who is here already. The first name is enough, as everybody uses it. */
export type Colleague = Pick<Person, "id" | "name" | "picture" | "focalPoint">;

export interface OpenPlace {
  /** What they would do: "Gardener". */
  role: string;
  /** The page of the job. Without one there is nothing to apply for, and it isn't shown. */
  href: string;
  /** One line: "Full time, from April". */
  about?: string;
  /** The last day to write to you: "2027-03-31". The day after, the place is gone from the page. */
  closes?: string;
  /** The `id` of the colleague it stands beside on a wide page. Without one it comes last. */
  beside?: string;
}

export { timeZone } from "@/content/office";
export { locale } from "@/content/words";

/**
 * The people are files in content/people/, the places in content/jobs/. The title has to be true without a free place
 * too: the count below it says how things are.
 */
export const text = {
  title: "Who else you meet, and who is missing",
  description:
    "Everybody here has been to a site, also those who write the bills. A frame without anybody in it is a job.",
};

export const labels = {
  /** The names of the two lists, for a screen reader. On a phone the second one can be read. */
  people: "Who is here",
  places: "Free places",
  /** One for each form that a number has in your language: "one" and "other" in English. */
  count: { one: "{count} free place", other: "{count} free places" } as Partial<
    Record<Intl.LDMLPluralRule, string>
  >,
  /** Read out behind the role: "Gardener, free place". */
  open: "free place",
  /** Below an empty chair, where the others have their name. */
  you: "Could be you",
  /** The last day to write to you. */
  until: "Until {date}",
  /** In place of the count, when no place is free. */
  none: "No free places just now.",
};

/** Everybody, in the order of their chairs. The page hands them over. */
export const people: readonly Colleague[] = [];

/** The page hands them over. One whose last day is over goes by itself. */
export const places: readonly OpenPlace[] = [];

/** What it is like, as facts that somebody could check, or an empty list. */
export const facts: readonly { label: ReactNode; text?: ReactNode }[] = [
  {
    label: "Four days",
    text: "Fridays are yours, at full pay. The workshop is locked, or somebody would come.",
  },
  { label: "One paid week first", text: "Come and work with us before either side says yes." },
  {
    label: "Every pay is on its page",
    text: "And what the others earn is on a sheet in the kitchen, ours too.",
  },
];

/** The page with all jobs, or `null`. */
export const all: { label: string; href: string } | null = null;

/** Where people can write to you when no place is free, or `null`. */
export const note: { label: string; href: string } | null = {
  label: "Leave us a line",
  href: `mailto:${email}`,
};
