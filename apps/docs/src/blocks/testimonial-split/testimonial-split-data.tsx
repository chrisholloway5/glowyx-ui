import { type Person, SampleLogo, SamplePortrait, type Testimonial } from "glowyx-ui";
import type { ReactNode } from "react";

export interface MeasuredResult {
  /** As people read it, with its unit: "−40%", "6 h", "3 of 4". It never wraps, so keep it short. */
  value: string;
  /** What was measured. */
  label: string;
  /** Against what, over what time, or who counted. Without it a figure is a claim. */
  basis: string;
}

export const labels = {
  /** The name of the section, which has no title, for a screen reader. */
  name: "What a customer says, and what was measured",
  sample: "Sample",
  /** Between the role and the company. */
  separator: ", ",
};

/** The language of the date, where the quote has one. */
export const locale = "en-US";

/**
 * Word for word what somebody said, and only with their leave. Praise by somebody who doesn't exist must not go
 * live, so ours says what to ask for, and `sample: true` writes the word Sample above it. Delete that line
 * when the words are real.
 */
export const quote: Testimonial = {
  id: "a-year-later",
  text: "Ask a year later, and ask what they do there now that they never did before. Breakfast outside from March on: a sentence like that stays with people.",
  person: {
    name: "Customer name",
    role: "Looks after the school garden",
    company: "Tolverby",
    picture: <SamplePortrait seed={11} crop="head" />,
  },
  sample: true,
};

/** The customer's logo in one colour, or `null`. An `img` has its name as the `alt`. */
export const logo: ReactNode = <SampleLogo name="Tolverby" mark={5} size="md" />;

/**
 * The large picture: the address of a photo, or an element such as your framework's image. It is tall on a wide
 * page, square on a tablet and flat on a phone, and `focalPoint` keeps the face in sight in all three.
 */
export const picture: Pick<Person, "picture" | "focalPoint"> | null = {
  picture: <SamplePortrait seed={11} crop="bust" />,
};

/**
 * One to three. Ours are noughts with a note on what belongs there, so that no invented figure goes live. Put in
 * what somebody has measured, or an empty list.
 */
export const results: readonly MeasuredResult[] = [
  { value: "00%", label: "What there is less of", basis: "Against what, and over what time" },
  { value: "0 h", label: "What it saves them", basis: "In a week or a year, and who counted" },
  { value: "0 of 0", label: "Who uses it now", basis: "Counted when, and by whom" },
];

/** The page that tells all of it, or `null`. */
export const story: { label: string; href: string } | null = {
  label: "How the garden came about",
  href: "#story",
};
