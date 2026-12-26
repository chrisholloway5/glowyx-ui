import { SampleLogo, SamplePicture, SamplePortrait, type Testimonial } from "glowyx-ui";
import type { ReactNode } from "react";

/** Sillmoor, the studio on all pages of this kind, its customers and what is told of them are made up. */
export const text = {
  /** What happened, in one line, and not the customer's name. */
  title: "A yard of asphalt became the room where lessons are held",
  description:
    "For forty years the yard of Tolverby was a car park with a climbing frame. Now there is shade on it at noon, and the third form grows the soup.",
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
  more: "Two more",
};

/** The language of the date, where the quote has one. */
export const locale = "en-US";

export const back: { label: string; href: string } | null = { label: "All work", href: "#work" };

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

export const customer: CaseCustomer = {
  name: "Tolverby",
  about: "A primary school in Ghent",
  logo: <SampleLogo name="Tolverby" mark={5} />,
  sample: true,
};

/** An `img` with its `alt`, or the image of your framework. It fills a wide box and may be cut at its edges. */
export const picture: ReactNode = (
  <SamplePicture scene="hills" label="Trees and a low house in the evening sun" />
);

export interface CaseResult {
  /** As people read it, with its unit: "−40%", "6 h", "3 of 4". It never wraps, so keep it short. */
  value: string;
  /** What was measured. */
  label: string;
  /** Against what, over what time, or who counted. Without it a figure is a claim. */
  basis: string;
}

/**
 * One to three. Ours are noughts with a note on what belongs there, so that no invented figure goes live. Put in
 * what somebody has measured, or an empty list.
 */
export const results: readonly CaseResult[] = [
  {
    value: "0 °C",
    label: "cooler on the yard at noon",
    basis: "Than when, measured on how many days",
  },
  {
    value: "00%",
    label: "of the rain stays on the ground",
    basis: "In a normal year, and who worked it out",
  },
  { value: "0 of 0", label: "forms have lessons outside", basis: "Counted when, and by whom" },
];

export interface CaseFact {
  term: string;
  /** One line, or several. */
  value: string | readonly string[];
  href?: string;
}

/** What people compare by, and the names that they want to ring up. One without a value leaves no line. */
export const facts: readonly CaseFact[] = [
  { term: "What", value: "A garden for 240 children", href: "#gardens" },
  { term: "Size", value: "2,100 m²" },
  { term: "When", value: "March 2024 to October 2025" },
  { term: "Price", value: "€186,000, trees included" },
  { term: "From us", value: ["Maud Everlant, gardens", "Wout Remmery, stone"] },
  { term: "From them", value: ["The head, the caretaker", "and two forms of nine-year-olds"] },
];

export interface CaseChapter {
  /** Its place in the address: "/work/school-yard#what-came-of-it". Links to it are sent around, so keep it. */
  id: string;
  title: string;
  paragraphs: readonly ReactNode[];
  /** Stands large below the chapter. */
  quote?: Testimonial;
}

export const chapters: readonly CaseChapter[] = [
  {
    id: "how-it-was",
    title: "How it was",
    paragraphs: [
      "The yard was asphalt from wall to wall, with one lime tree in a ring of concrete. In June nobody could sit on it after eleven. The rain ran down the ramp and into the gym, and the caretaker kept sandbags beside the door.",
      "The school had asked us for a new climbing frame. We watched three breaks from the staircase, and then asked for something else: a year, and leave to take the asphalt out.",
    ],
  },
  {
    id: "what-we-did",
    title: "What we did",
    paragraphs: [
      "We broke up two thirds of it and left the rest where bicycles and deliveries need it. The pieces became the walls of four raised beds, so no lorry had to take them away. The ramp now ends in a hollow with willows, which holds the water of one hard hour.",
      "The children chose where the paths go, by walking. We photographed their tracks in the snow of January and drew the paths where the tracks were. The benches come from our own workshop, at two heights. The teachers use the lower one.",
    ],
    /**
     * Word for word what somebody said, and only with their leave. Praise by somebody who doesn't exist must
     * not go live, so ours says what to ask for. Delete `sample: true` when the words are real.
     */
    quote: {
      id: "who-was-against-it",
      text: "Ask somebody who was against it at first, and ask what changed their mind. That sentence is worth more here than any praise.",
      person: {
        name: "Customer name",
        role: "Looks after the school garden",
        company: "Tolverby",
        picture: <SamplePortrait seed={11} crop="head" />,
      },
      sample: true,
    },
  },
  {
    id: "what-came-of-it",
    title: "What came of it",
    paragraphs: [
      "In the second summer we came back, sat there for a morning and counted, as we do everywhere. The figures at the top are from that morning, and from the caretaker's own book.",
      "What went wrong belongs here too. The first hedge dried out in the holidays, because nobody had been asked to water it. We planted it again and paid for it. Now two families have the key, and a list hangs in the shed.",
    ],
  },
];

/** One to four, each with a line below it that says what one sees. */
export const pictures: readonly { picture: ReactNode; caption?: string }[] = [
  {
    picture: <SamplePicture scene="plan" label="A plan with a table in its middle" />,
    caption: "The plan, with the paths where the tracks were",
  },
  {
    picture: <SamplePicture scene="workshop" label="A workbench under a wall of tools" />,
    caption: "Benches at two heights, in our workshop",
  },
];

/** What to do next, or `null`. */
export const call: { title: string; text?: string; label: string; href: string } | null = {
  title: "Do you have a yard like that?",
  text: "We come twice, once in the morning and once in the evening, and draw nothing before.",
  label: "Ask for a walk",
  href: "#walk",
};

export interface FurtherCase {
  title: string;
  href: string;
  /** Whose it is, or who they are. */
  customer: string;
  picture?: ReactNode;
}

/** Two further stories, or an empty list. */
export const more: readonly FurtherCase[] = [
  {
    title: "An oven with a window, and a queue that likes to wait",
    href: "#bakery",
    customer: "A bakery in the north",
    picture: <SamplePicture scene="table" label="" />,
  },
  {
    title: "Nine balconies that drain into one wall of ferns",
    href: "#balconies",
    customer: "Kelpworth",
    picture: <SamplePicture scene="street" label="" />,
  },
];

/** Stands on paper alone: where the page is, and whom to ring up. `null` leaves it out. */
export const paper: string | null = "sillmoor.example/work/school-yard · hello@sillmoor.example";
