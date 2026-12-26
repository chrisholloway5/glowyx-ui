import {
  type Article,
  type Author,
  type Person,
  SamplePicture,
  SamplePortrait,
  type Topic,
} from "glowyx-ui";
import type { ReactNode } from "react";

/** The words of the page. The magazine, its town and everybody in it are made up. */
export const labels = {
  /** Counted from the list, so that it is always true. */
  count: (count: number, since: string) =>
    count === 1 ? `1 piece, from ${since}` : `${count} pieces since ${since}`,
  /** For somebody who has left. Their page stays, since every piece of theirs leads to it. */
  left: (until: string) => `Wrote here until ${until}`,
  /** Above what they are working on. */
  desk: "On the desk now",
  feed: (name: string) => `All of ${name} as a feed`,
  /** What a screen reader hears for the ways to reach them, with the label that a link has of its own. */
  email: (name: string, label?: string) => `Write to ${name}${label ? `, ${label}` : ""}`,
  phone: (name: string, label?: string) => `Call ${name}${label ? `, ${label}` : ""}`,
  website: (name: string, label?: string) => `Website of ${name}${label ? `, ${label}` : ""}`,
  profile: (name: string, label?: string) => (label ? `${name} on ${label}` : `Profile of ${name}`),
  /** On the button that opens a long text, and what a screen reader hears after it. */
  more: "Read on",
  less: "Show less",
  about: (name: string) => `about ${name}`,
  /** The name of the subjects to choose from, and the first of them. */
  topics: "Subjects",
  all: "Everything",
  newest: "Newest",
  /** Above the older pieces, which have one line each. */
  before: "Before that",
  /** Beside a piece that others wrote too. */
  together: (names: string) => `with ${names}`,
  updated: "Updated",
  minutes: (minutes: number) => `${minutes} min read`,
  /** For somebody who has just begun. */
  none: "The first piece isn't out yet.",
};

/** The language of the dates. */
export const locale = "en-GB";

/** Somebody who writes, with what stands on their own page alone. */
export interface Writer extends Person {
  /** The month in which they left: "2024-06". It takes away the ways to reach them. */
  until?: string;
  /** What they are working on: a sentence, and gone as soon as it is done. */
  desk?: ReactNode;
  /** The address of a feed with their pieces. */
  feed?: string;
}
/** An empty line in `bio` begins a new paragraph. */
export const person: Writer = {
  id: "ines",
  name: "Ines Haddad",
  role: "Boats and Workshop",
  bio: "Ines repairs boats from Monday to Thursday and writes about them on Fridays, with whatever is still on her hands. She came to us in 2021 with one page about a clamp.\n\nShe has never owned a boat that floated on the day she bought it.",
  desk: "A tender with no name and four owners. If you know the fifth, write.",
  feed: "#feed",
  links: [
    { kind: "email", href: "ines@varrowby.example" },
    { kind: "website", href: "https://slip-four.example" },
  ],
  picture: <SamplePortrait seed={7} crop="half" />,
};

const topic = (id: string, name: string): Topic => ({ id, name, href: `#topic-${id}` });
const boats = topic("boats", "Boats");
const workshop = topic("workshop", "Workshop");
const people = topic("people", "People");

const ines: Author = { id: "ines", name: "Ines Haddad" };
const marta: Author = { id: "marta", name: "Marta Ellingrud", href: "#marta" };

/** An article as the other pages have it. The older ones need neither a summary nor a picture. */
export interface AuthorPiece extends Omit<Article, "summary"> {
  summary?: string;
  /** Your picture, in place of the one that `picture` names. */
  media?: ReactNode;
}

/** One of the older ones. */
const line = (published: string, about: Topic, title: string): AuthorPiece => {
  const id = title
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-");
  return { id, href: `#${id}`, title, published, topics: [about], authors: [ines] };
};

/** Everything they wrote, in any order, and also what they wrote with others. */
export const pieces: readonly AuthorPiece[] = [
  {
    ...line("2026-06-05", boats, "Back in the water"),
    summary:
      "She floated, then she leaked, and by the evening she had stopped. What a dry hull does in its first six hours, and why nobody should bail in a hurry.",
    words: 2300,
    media: <SamplePicture scene="harbour" label="" />,
  },
  {
    ...line("2026-05-14", workshop, "Three kinds of oil, and which one stays sticky"),
    summary: "Eleven boards, eleven weeks on a windowsill, and one that still takes fingerprints.",
    words: 1180,
    media: <SamplePicture scene="object" seed={3} label="" />,
  },
  {
    ...line("2026-04-09", boats, "Two new planks"),
    authors: [ines, marta],
    summary:
      "Larch, a steam box made of drainpipe, and four minutes to bend each plank before it is stiff again.",
    words: 1300,
    updated: "2026-05-28",
    media: <SamplePicture scene="workshop" label="" />,
  },
  {
    ...line("2026-03-15", boats, "Drying a hull slowly enough that nothing splits"),
    summary: "Eleven weeks, two wet sheets and a thermometer. The barn did most of the work.",
    words: 1840,
    updated: "2026-04-02",
    media: <SamplePicture scene="hills" label="" />,
  },
  {
    ...line("2026-03-08", boats, "What forty coats of paint were hiding"),
    summary: "Green, white, green, a name, and under the name another one.",
    words: 1520,
    media: <SamplePicture scene="studio" label="" />,
  },
  line("2026-03-03", boats, "A boat that waited thirty years"),
  line("2026-01-18", workshop, "Sharpening a chisel without a guide"),
  line("2025-11-23", workshop, "The sound of a plane that is set right"),
  line("2025-11-23", workshop, "A handle for an old spade"),
  line("2025-09-04", boats, "A boat in the kitchen"),
  line("2025-08-17", workshop, "Why the drawer sticks in August"),
  line("2025-06-12", people, "The man who mends umbrellas for nothing"),
  line("2024-09-14", boats, "Three knots worth an evening"),
  { ...line("2024-07-07", boats, "No two pairs of oars are alike"), authors: [marta, ines] },
  line("2023-11-05", boats, "A winter cover from a lorry's tarpaulin"),
  line("2023-06-11", boats, "She has a name. Don't paint over it"),
  line("2022-12-11", boats, "Ice on the slip"),
  line("2022-01-30", people, "Her father built the boats. She sells the wood"),
  line("2021-11-14", boats, "How I learnt to trust a clamp"),
];
