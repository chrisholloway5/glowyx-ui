import { SampleLogo, SamplePortrait, type Testimonial, type TestimonialLabels } from "glowyx-ui";
import type { ReactNode } from "react";

export const labels: TestimonialLabels & {
  /** The name of the section, which has no title, for a screen reader. */
  name: string;
} = {
  name: "What a customer says",
  sample: "Sample",
  more: "Read more",
  less: "Show less",
  quoteBy: (name) => `of the quote by ${name}`,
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
  id: "before-and-after",
  text: "Ask what it took before, and what it takes now. Two evenings then, a lunch break today: a sentence like that stays with people.",
  highlight: "Two evenings then, a lunch break today",
  person: {
    name: "Customer name",
    role: "Runs the spring fair",
    company: "Osterfen",
    picture: <SamplePortrait seed={7} crop="head" />,
  },
  sample: true,
};

/** The company's logo above the words, in one colour, or `null`. An `img` has its name as the `alt`. */
export const logo: ReactNode = <SampleLogo name="Osterfen" mark={5} size="md" />;

/** The large picture of the look `portrait`. The name stands beside it, so it needs no `alt` text. */
export const portrait: ReactNode = <SamplePortrait seed={7} crop="half" />;

/** The page that tells all of it, or `null`. */
export const story: { label: string; href: string } | null = {
  label: "How they plan the fair",
  href: "#story",
};
