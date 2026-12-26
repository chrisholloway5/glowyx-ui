import { type Author, type Person, SamplePortrait } from "glowyx-ui";

/** Somebody who writes. An `Author` of your articles will do as he is. */
export interface Writer extends Omit<Author, "picture" | "links"> {
  /** The address of a portrait, or an element that fills a square. Without one: the initials. */
  picture?: Person["picture"];
  /** Where else to find somebody. Say whose it is: "Ines's website". The kind gives it an icon. */
  links?: readonly { label: string; href: string; kind?: "website" | "email" | "profile" }[];
  /** What else to read by the same hand: two titles, not ten. */
  articles?: readonly { title: string; href: string }[];
}

/** Somebody who knows the subject and has read the piece. It takes all three to be worth something. */
export interface Checker {
  name: string;
  role: string;
  /** The day, "2026-04-09". */
  date: string;
  href?: string;
}

export const text = {
  title: "About the author",
};

export const labels = {
  /** The title above several. */
  titleOfSeveral: "About the authors",
  more: (name: string) => `More by ${name}`,
  checked: "Checked by",
};

/** The language of the date. */
export const locale = "en-US";

/** Keep one record for each person, and what is said here is the same below every piece. */
export const authors: readonly Writer[] = [
  {
    id: "ines",
    name: "Ines Haddad",
    role: "Repairs wooden boats",
    text: "Ines took over a boat shed eleven years ago without knowing how to steam a plank. She writes down what went wrong, so that you can make other mistakes.",
    picture: <SamplePortrait seed={7} crop="head" className="size-full" />,
    href: "#ines",
    links: [{ label: "Ines's website", href: "#ines-website", kind: "website" }],
    articles: [
      { title: "What the tide brings to a workshop", href: "#tide" },
      { title: "Forty coats of varnish, and why the last one failed", href: "#varnish" },
    ],
  },
];

/** For advice that people act on. `null` for a story. */
export const checker: Checker | null = {
  name: "Marta Kovač",
  role: "Master boatbuilder",
  date: "2026-04-09",
};
