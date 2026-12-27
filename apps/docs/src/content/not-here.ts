import { GITHUB_URL, sourceUrl } from "./site.ts";

/**
 * What people look for and has no page here. Search shows the note only while none of our names fits
 * what was typed. Once a piece goes by one of the names, dialog-rows.test.ts asks to take it out.
 * Plain data, for the browser too.
 */
export interface NotHere {
  /** What people type, as `normalise` writes it. */
  names: readonly string[];
  /** What to take instead. */
  note: string;
  /** Where that is, on the site or elsewhere. */
  href: string;
  /** What is there, behind “Go to”. */
  title: string;
}

const brands = ["apple", "facebook", "github", "google", "instagram", "linkedin", "youtube"];

export const notHere: readonly NotHere[] = [
  {
    names: ["markdown editor"],
    note: "Nothing here writes Markdown. Rich Text Editor takes its signs as they are typed, such as ## for a heading, and gives HTML.",
    href: "/docs/components/rich-text-editor/",
    title: "Rich Text Editor",
  },
  {
    names: ["yup", "formik", "valibot"],
    note: "Form needs no form library. The guide shows it alone, and with Zod, React Hook Form and TanStack Form.",
    href: "/docs/forms/",
    title: "Forms",
  },
  {
    names: [
      "brand icons",
      "social icons",
      ...brands.flatMap((brand) => [`${brand} icon`, `${brand} logo`]),
    ],
    note: "Logos of brands aren’t among our icons. Simple Icons has them.",
    href: "https://simpleicons.org",
    title: "Simple Icons",
  },
  {
    names: ["license", "mit"],
    note: "Glowyx UI is free and MIT licensed, for paid work too.",
    href: sourceUrl("LICENSE"),
    title: "the licence",
  },
  {
    names: ["github", "repository"],
    note: "The source, the issues and the wiki are on GitHub.",
    href: GITHUB_URL,
    title: "GitHub",
  },
];
