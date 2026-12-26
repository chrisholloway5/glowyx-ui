import { addressOf } from "./address";
import { type Note, notes } from "./notes";
import { type Kind, type Project, projects } from "./projects";
import { inText } from "./words";

/** Your name, here and nowhere else. */
const name = "Wenna Tarrock";

export const site = {
  name,
  /** Where it stands on the web: for the sitemap, and for links that people share. */
  url: "https://wennatarrock.example",
  /** What you are, in two or three words. */
  trade: "Graphic designer",
  description: `${name} draws posters, books, signs and maps, and shows how each of them came about.`,
  email: "hello@wennatarrock.example",
  place: "Morrowby",
  /** From when on somebody can have you. */
  free: "Free for new work from March 2027",
  /** When you answer: the page to write to you says it, and so does the form. */
  reply: "I answer within two working days.",
  /** Of the pictures beside a shared link, and of the bar around the page on a phone. White words stand on it. */
  colour: "#b0350f",
};

/**
 * True for as long as the person, the works, their customers and the notes are the invented ones that came with
 * this site: the foot of every page says so. Make it false when all of it is yours.
 */
export const isSample: boolean = true;

export interface Page {
  title: string;
  /** One sentence for a search engine, and for whoever is sent the link. */
  description: string;
  href: string;
}

const page = (path: `/${string}`, title: string, description: string): Page => ({
  title,
  description,
  href: addressOf(path),
});

/** Every page, once. The menu, the sitemap and all links take the address from here. */
export const pages = {
  home: page("/", `${name}, ${inText(site.trade)}`, site.description),
  work: page(
    "/work",
    "Work",
    "All works from the newest to the oldest, or only those of one kind.",
  ),
  about: page(
    "/about",
    "About",
    `Who ${name} is, what working together is like, and a working life with its years, to read or to print.`,
  ),
  notes: page(
    "/notes",
    "Notes",
    "Short texts about drawing for print, for walls and for people who are on their way.",
  ),
  contact: page(
    "/contact",
    "Contact",
    `Say what it is, who will see it and when it has to be there. ${site.reply}`,
  ),
  privacy: page(
    "/privacy",
    "Privacy",
    "What this website knows about you, what the form sends, and how long it is kept.",
  ),
};

/** What stands in the header: the notes only when there are any. The privacy notice is in the footer. */
export const menu: readonly Page[] = [
  pages.work,
  pages.about,
  ...(notes.length > 0 ? [pages.notes] : []),
  pages.contact,
];

/** The page of a work in projects.ts. */
export const pageOf = ({ id, title, description }: Project): Page =>
  page(`/work/${id}`, title, description);

/** The page of a note in notes.tsx. */
export const pageOfNote = ({ id, title, description }: Note): Page =>
  page(`/notes/${id}`, title, description);

/** For the sitemap and the pictures of shared links. Without a note there is no page for notes. */
export const allPages = (): Page[] => [
  ...Object.values(pages).filter((each) => each !== pages.notes || notes.length > 0),
  ...projects.map(pageOf),
  ...notes.map(pageOfNote),
];

/** The works of one kind. The page of all works reads it from its address. */
export const workOf = (kind: Kind) => `${pages.work.href}?kind=${encodeURIComponent(kind)}`;
