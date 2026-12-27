import { SamplePortrait, type Testimonial, type TestimonialLabels } from "glowyx-ui";

export const text = {
  title: "What they would tell a colleague",
  description: "Seven customers, from one person to six hundred.",
};

export const labels: TestimonialLabels & {
  /** What the quotes are to a screen reader, on the way in. */
  quotes: string;
  carousel: string;
  slide: string;
  slides: string;
  previous: string;
  next: string;
  /** How far one has come. It is the name of each quote too. */
  count: (at: number, all: number) => string;
  /** The row of portraits in the look `one`, and each of them. */
  people: string;
  show: (name: string, role: string) => string;
} = {
  quotes: "Quotes from customers",
  carousel: "carousel",
  slide: "slide",
  slides: "Quotes",
  previous: "Previous quote",
  next: "Next quote",
  count: (at, all) => `${at} of ${all}`,
  people: "Whose words to read",
  show: (name, role) => (role ? `${name}, ${role}` : name),
  sample: "Sample",
  more: "Read more",
  less: "Show less",
  quoteBy: (name) => `of the quote by ${name}`,
  separator: ", ",
};

/** The language of the dates, where a quote has one. */
export const locale = "en-US";

/**
 * Word for word what somebody said, and only with their leave. The strongest comes first, as many people never see
 * the second. Praise by people who don't exist must not go live, so ours say whom to ask, and `sample: true` writes
 * the word Sample on each. Delete that line when the words are real.
 */
export const quotes: readonly Testimonial[] = [
  {
    id: "doubt",
    text: "Begin with the one who didn't believe you. What did they expect to go wrong, and what happened instead? Whoever reads this has the same doubt, and hears the answer from somebody who had it too.",
    person: {
      name: "Customer name",
      role: "Head of the library",
      company: "Tarnwicket",
      picture: <SamplePortrait seed={5} crop="head" />,
    },
    sample: true,
  },
  {
    id: "switched",
    text: "Ask somebody who came from another product. What made them look around, and how long did the move take, in days?",
    person: {
      name: "Customer name",
      role: "Runs the club",
      company: "Osterfen",
      picture: <SamplePortrait seed={7} crop="head" />,
    },
    sample: true,
  },
  {
    id: "smallest",
    text: "Your smallest customer. A person alone wants to know that they don't pay for a department.",
    person: {
      name: "Customer name",
      role: "Repairs clocks",
      company: "Pellingrove",
      picture: <SamplePortrait seed={3} crop="head" />,
    },
    sample: true,
  },
  {
    id: "largest",
    text: "Your largest customer, and not from the board. Let the person speak who had to bring six hundred people along, and ask what they would do in another order today.",
    person: {
      name: "Customer name",
      role: "Lights and sound",
      company: "Kelpworth",
      picture: <SamplePortrait seed={4} crop="head" />,
    },
    sample: true,
  },
  {
    id: "daily",
    text: "Somebody who uses it every day and never chose it. If they say what still annoys them, leave it in: the rest is believed because of it.",
    person: {
      name: "Customer name",
      role: "Drives the van",
      company: "Tolverby",
      picture: <SamplePortrait seed={12} crop="head" />,
    },
    sample: true,
  },
  {
    id: "number",
    text: "One number from the books, with what it was before: hours in a week, letters in a drawer, days until an answer.",
    person: {
      name: "Customer name",
      role: "Keeps the accounts",
      company: "Brindlemoor",
      picture: <SamplePortrait seed={9} crop="head" />,
    },
    sample: true,
  },
  {
    id: "trouble",
    text: "The one for whom something went wrong. How soon did you answer, and what did you do? Nobody believes that it never happens.",
    person: {
      name: "Customer name",
      role: "Opens the hall",
      company: "Wexcombe",
      picture: <SamplePortrait seed={2} crop="head" />,
    },
    sample: true,
  },
];
