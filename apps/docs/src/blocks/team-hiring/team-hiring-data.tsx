import { type Person, SamplePortrait } from "glowyx-ui";
import type { ReactNode } from "react";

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

/** The language of the dates and of the count: that of the page. */
export const locale = "en-US";

/** Where you are, so that a place closes at your midnight. */
export const timeZone = "Europe/Brussels";

/**
 * Sillmoor, the studio on all pages of this kind, and its people are made up. The title has to be true without
 * a free place too: the count below it says how things are.
 */
export const text = {
  title: "The long table, and who sits at it",
  description: "On Wednesdays we all eat at it. An empty chair is a job, and leads to its page.",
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

/** Everybody, in the order of their chairs. */
export const people: readonly Colleague[] = [
  { id: "maud", name: "Maud", picture: <SamplePortrait seed={9} crop="head" /> },
  { id: "nele", name: "Nele", picture: <SamplePortrait seed={5} crop="head" /> },
  { id: "kofi", name: "Kofi", picture: <SamplePortrait seed={12} crop="head" /> },
  { id: "anselm", name: "Anselm", picture: <SamplePortrait seed={2} crop="head" /> },
  { id: "linh", name: "Linh", picture: <SamplePortrait seed={7} crop="head" /> },
  { id: "joris", name: "Joris", picture: <SamplePortrait seed={4} crop="head" /> },
  { id: "abena", name: "Abena", picture: <SamplePortrait seed={6} crop="head" /> },
  { id: "wout", name: "Wout", picture: <SamplePortrait seed={8} crop="head" /> },
  { id: "yasmin", name: "Yasmin", picture: <SamplePortrait seed={3} crop="head" /> },
  { id: "harjit", name: "Harjit", picture: <SamplePortrait seed={10} crop="head" /> },
  { id: "ruth", name: "Ruth", picture: <SamplePortrait seed={11} crop="head" /> },
];

/** Only places that are really free. An empty list says so in their stead. */
export const places: readonly OpenPlace[] = [
  { role: "Gardener", href: "#gardener", about: "Four days, from March", beside: "kofi" },
  { role: "Apprentice joiner", href: "#apprentice", about: "Three years, paid", beside: "yasmin" },
];

/** What it is like, as facts that somebody could check, or an empty list. */
export const facts: readonly { label: ReactNode; text?: ReactNode }[] = [
  { label: "Four days", text: "Fridays belong to you, at full pay. The phone is off then." },
  {
    label: "Two weeks first",
    text: "Come and work with us before either side says yes. We pay for them.",
  },
  {
    label: "One dog",
    text: "She is nobody's, sleeps under the plan chest, and comes along to site visits.",
  },
];

/** The page with all jobs, or `null`. */
export const all: { label: string; href: string } | null = {
  label: "How we hire, and all jobs",
  href: "#jobs",
};

/** Where people can write to you when no place is free, or `null`. */
export const note: { label: string; href: string } | null = {
  label: "Leave us a note",
  href: "mailto:hello@sillmoor.example",
};
