import { type Person, SamplePortrait } from "glowyx-ui";
import type { ReactNode } from "react";

export interface Leader extends Pick<Person, "id" | "name" | "role" | "picture" | "focalPoint"> {
  /** One sentence, set as large as a title. About their work: "passionate" says nothing. */
  words?: string;
  /** They have said it themselves, word for word. It gets quotation marks then. */
  said?: boolean;
  /** A paragraph, or several. */
  about?: ReactNode;
  links?: readonly { label: string; href: string }[];
}

/** Sillmoor, the studio on all pages of this kind, and its people are made up. */
export const text = {
  title: "Three people answer for all of it",
  description:
    "You meet every one of them before anything is drawn. After that, one of the three is yours until the last tree is in.",
};

/**
 * Two to four: for more, this setting is too large. `picture` is the address of a photo, best a tall one, and
 * `focalPoint` says where the face is in it.
 */
export const people: readonly Leader[] = [
  {
    id: "maud",
    name: "Maud Everlant",
    role: "Gardens",
    words: "I draw last. First I want to know where the dog sleeps.",
    said: true,
    about:
      "Began the studio in 2011 with a van and forty hornbeams that nobody had paid for. Walks every place in the rain before she says a word about it, and still plants the first tree of each garden herself.",
    links: [{ label: "Write to Maud", href: "mailto:maud@sillmoor.example" }],
    picture: <SamplePortrait seed={9} crop="half" />,
  },
  {
    id: "joris",
    name: "Joris Tannewald",
    role: "Rooms",
    words: "A window in the right place saves you an extension.",
    said: true,
    about:
      "Was a joiner before he was an architect, and it shows on his drawings: every line on them can be cut. Talks to the building office, so that you don't have to.",
    links: [
      { label: "Write to Joris", href: "mailto:joris@sillmoor.example" },
      { label: "His notes on windows", href: "#notes-on-windows" },
    ],
    picture: <SamplePortrait seed={4} crop="half" />,
  },
  {
    id: "yasmin",
    name: "Yasmin Overdael",
    role: "The workshop, and the money",
    words: "Every price has a drawing behind it. Without one it is a wish.",
    said: true,
    about:
      "Runs the shop by the old dock where the benches and tables are made, and writes all the offers. If one of ours turns out too low, that is her problem and not yours.",
    links: [{ label: "Write to Yasmin", href: "mailto:yasmin@sillmoor.example" }],
    picture: <SamplePortrait seed={3} crop="half" />,
  },
];
