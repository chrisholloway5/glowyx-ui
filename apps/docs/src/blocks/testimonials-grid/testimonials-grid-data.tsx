import { SamplePortrait, type Testimonial, type TestimonialLabels } from "glowyx-ui";

/**
 * Word for word what somebody said, and only with their leave. Praise by people who don't exist must not
 * go live, so ours say what to ask for, and `sample: true` writes the word Sample on each. Delete that line
 * when the words are real.
 */
export interface GridQuote extends Testimonial {
  /** Larger text and, among four or more, the place of two. For one, the first or the second. */
  featured?: boolean;
}

export const text = {
  title: "What people say after their first event",
  description: "We ask everybody the same two questions, and print the answers as they came.",
};

export const labels: TestimonialLabels & {
  /** The button that brings the quotes a phone doesn't show at first. */
  rest: (count: number) => string;
} = {
  sample: "Sample",
  more: "Read more",
  less: "Show less",
  quoteBy: (name) => `of the quote by ${name}`,
  separator: ", ",
  rest: (count) => `Show ${count} more`,
};

/** The language of the dates, where a quote has one. */
export const locale = "en-US";

export const quotes: readonly GridQuote[] = [
  {
    id: "before",
    text: "Put the strongest one here. Let your customer say what an ordinary Tuesday was like before, and what it is like now, in the words they would use at home.",
    person: {
      name: "Customer name",
      role: "Runs the club",
      company: "Osterfen",
      picture: <SamplePortrait seed={7} crop="head" />,
    },
    featured: true,
    sample: true,
  },
  {
    id: "number",
    text: "A number is worth more than praise: how many hours a week, from what to what.",
    person: {
      name: "Customer name",
      role: "Lights and sound",
      company: "Kelpworth",
      picture: <SamplePortrait seed={4} crop="head" />,
    },
    sample: true,
  },
  {
    id: "doubt",
    text: "Ask what nearly kept them from trying it. Somebody who reads this has the same doubt right now, and an answer from a colleague counts for more than one from you.",
    person: {
      name: "Customer name",
      role: "Head of the library",
      company: "Tarnwicket",
      picture: <SamplePortrait seed={5} crop="head" />,
    },
    sample: true,
  },
  {
    id: "small",
    text: "One small thing that they would miss.",
    person: {
      name: "Customer name",
      role: "Volunteer",
      company: "Pellingrove",
      picture: <SamplePortrait seed={3} crop="head" />,
    },
    sample: true,
  },
  {
    id: "team",
    text: "Let somebody speak who uses it every day and didn't choose it. If they say what still annoys them, leave that in: it makes the rest believable.",
    person: {
      name: "Customer name",
      role: "Drives the van",
      company: "Tolverby",
      picture: <SamplePortrait seed={12} crop="head" />,
    },
    sample: true,
  },
];
