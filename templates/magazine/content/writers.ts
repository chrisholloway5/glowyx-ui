import type { Author, PersonLink } from "glowyx-ui";
import { addressOf } from "./paper";

export interface Writer extends Author {
  role: string;
  /** Their page begins with it. An empty line begins a new paragraph. */
  bio: string;
  /** The picture that stands for them, in public/pictures/. A portrait does as well. */
  tool: string;
  /** A wide one for the top of their page. Without it the other one stands beside their name. */
  band?: string;
  /** What they are working on, in a sentence. Take it out once it's done. */
  desk?: string;
  /** The month in which they left, "2024-06". Their page stays, as every piece of theirs leads to it. */
  until?: string;
  /** How to reach them. */
  ways?: readonly PersonLink[];
  href: string;
}

const writer = (id: string, name: string, more: Omit<Writer, "id" | "name" | "href">): Writer => ({
  id,
  name,
  href: addressOf(`/writers/${id}`),
  ...more,
});

/** Everybody who writes or has written. An article names one or more by the first word: `by: ines, marta`. */
export const writers: readonly Writer[] = [
  writer("ruth", "Ruth Ansbury", {
    role: "Editor",
    tool: "pencil.svg",
    band: "pencil-wide.svg",
    bio: "Ruth answers for all of this. She learnt printing, began the magazine in 2016 with a loan and eleven pages about a pump, and reads every letter herself.\n\nShe corrects in red, and other people’s shopping lists too.",
    ways: [{ kind: "email", href: "ruth@varrowby.example" }],
  }),
  writer("ines", "Ines Haddad", {
    role: "Boats and Workshop",
    tool: "plane.svg",
    band: "plane-wide.svg",
    bio: "Ines repairs boats from Monday to Thursday and writes about them on Fridays, with whatever is still on her hands. She came to us in 2021 with one page about a clamp.\n\nShe has never owned a boat that floated on the day she bought it.",
    desk: "A tender with no name and four owners. If you know the fifth, write.",
    ways: [{ kind: "email", href: "ines@varrowby.example" }],
  }),
  writer("marta", "Marta Ellingrud", {
    role: "Master boatbuilder",
    tool: "iron.svg",
    band: "iron-wide.svg",
    bio: "Marta has built nineteen boats and repaired some four hundred. She writes seldom. Since 2018 she has read everything that we print about boats before we print it, and what she takes out is gone.\n\nShe lives above her workshop and says that it’s below her flat.",
    ways: [{ kind: "email", href: "marta@varrowby.example" }],
  }),
  writer("tomas", "Tomas Wray", {
    role: "Garden",
    tool: "can.svg",
    band: "can-wide.svg",
    bio: "Tomas gardens where nobody else would, eighty metres from the sea. He was a surveyor for thirty years, and counts everything: plants, birds, caterpillars, and the days since it last rained.\n\nHe is number 63 on the list for an allotment.",
    desk: "Whether seaweed is worth the carrying. So far it is, up to the second bucket.",
    ways: [{ kind: "email", href: "tomas@varrowby.example" }],
  }),
  writer("noor", "Noor Castell", {
    role: "Kitchen",
    tool: "ladle.svg",
    band: "ladle-wide.svg",
    bio: "Noor cooked on ships for eleven years, and then for a school. She has written about food here since the first issue, and prints nothing that she hasn’t made three times.\n\nThe kitchen scales in her pieces belong to the magazine, and are lent out a good deal.",
    ways: [{ kind: "email", href: "noor@varrowby.example" }],
  }),
  writer("dov", "Dov Merrick", {
    role: "Harbour and People",
    tool: "notebook.svg",
    band: "notebook-wide.svg",
    bio: "Dov was a postman, which is how he knows where everybody lives. He writes about the harbour and about people who can do something, and asks again on Thursday if somebody has said that they don’t know yet.\n\nHe has a bad back, and it comes up in his pieces more often than he thinks.",
    desk: "The bench on the east quay.",
    ways: [
      { kind: "email", href: "dov@varrowby.example" },
      { kind: "phone", href: "+44 1632 960 117" },
    ],
  }),
  writer("eluned", "Eluned Frayne", {
    role: "Books",
    tool: "lens.svg",
    band: "lens-wide.svg",
    bio: "Eluned ran the library on Harbour Road until 2022, and has read for us since. She doesn’t give stars. She says who a book is for, and mostly it’s for somebody.\n\nShe weighs salt.",
    ways: [{ kind: "email", href: "eluned@varrowby.example" }],
  }),
  writer("jory", "Jory Penrice", {
    role: "Workshop",
    tool: "gauge-tool.svg",
    band: "gauge-tool-wide.svg",
    bio: "Jory made furniture for fifty-one years and wrote the workshop pages from the first issue on. In June 2024 he gave away his tools, all but one, and stopped.\n\nHe still sends us corrections, by post.",
    until: "2024-06",
  }),
];

/** One of them, by the word that an article has. */
export const writerOf = (id: string) => writers.find((writer) => writer.id === id);
