import { SampleLogo } from "glowyx-ui";
import type { ReactNode } from "react";

export interface DocsLink {
  label: string;
  href: string;
}

/** One of the two: `page` lies in the folder of each version, `href` beside them all. */
export interface DocsPart {
  label: string;
  /** What the addresses of its pages begin with: "api" for "api/documents". Empty for all the others. */
  page?: string;
  href?: string;
}

/** What the search knows of a page, or of a heading on it. */
export interface SearchEntry {
  title: string;
  href: string;
  /** Where the page belongs: "Guide, Write". */
  trail?: string;
  heading?: string;
  /** Some of its words. They are searched as well, and shown below the title. */
  text?: string;
}

export interface DocsVersion {
  /** What people call it: "3.2". */
  id: string;
  /** What becomes of it, in a few words. */
  note?: string;
  /** Whether people should better read another one. The header then leads to the first that isn't old. */
  isOld?: boolean;
  /** Where its pages lie: "/docs", "/docs/2". */
  folder: string;
  /** All its pages as they stand after the folder, the first one first. Links to another version go by it. */
  pages: readonly string[];
  /** What its search looks through: a list, or the address of a file with one. Without it there is no search. */
  index?: string | readonly SearchEntry[];
}

export const labels = {
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
  /** The names of the two rows of links, for a screen reader. */
  parts: "Documentation",
  links: "More from Quillfen",
  /** The button with the version on it, for a screen reader, and the head of its menu. */
  version: (id: string) => `Version ${id}`,
  versions: "Versions",
  /** Beside a version that hasn't got the page people are on. */
  lacksPage: "Without this page, so it opens at the start",
  /** Leads out of an old version: to the same page, or to the first one where that is gone. */
  samePage: (id: string) => `This page in ${id}`,
  goTo: (id: string) => `Go to ${id}, where this page is gone`,
  /** The button that opens the sheet on a phone, and the one that closes it. */
  menu: "Menu",
  close: "Close",
  /** The search. */
  search: "Search",
  searchHint: "Search the documentation",
  searching: "Loading what there is to find",
  found: (count: number) => (count === 1 ? "1 result" : `${count} results`),
  nothing: (words: string) => `Nothing here has the words “${words}”.`,
  /** Above results that are like the words and don't have them. */
  guessed: (words: string) => `Nothing has “${words}”. These come near:`,
  failed: "The search didn’t load.",
  retry: "Try again",
  allResults: (words: string) => `All results for “${words}”`,
};

/** An `img` with the company's name as its `alt` does as well. */
export const brand: ReactNode = <SampleLogo name="Quillfen" mark={3} size="sm" />;

/** The second row. A version that has no page of a part leaves it out. */
export const parts: readonly DocsPart[] = [
  { label: "Guide", page: "" },
  { label: "Components", page: "components" },
  { label: "API", page: "api" },
  { label: "Changelog", href: "/changelog" },
];

/** Two or three. A phone and a tablet have them in the sheet. */
export const links: readonly DocsLink[] = [
  { label: "Examples", href: "/examples" },
  { label: "Forum", href: "/forum" },
];

/** Where the code is, as a sign at the end, or `null`. */
export const source: DocsLink | null = { label: "Source code", href: "#source" };

/** In your project a build writes this from your pages into one file for each version. */
const index: readonly SearchEntry[] = [
  {
    title: "What Quillfen is",
    href: "/docs/start",
    trail: "Guide, Start",
    text: "An editor for shared documents that you build into your own app.",
  },
  {
    title: "Install it",
    href: "/docs/install",
    trail: "Guide, Start",
    text: "One package for the page and one for your server. Node 22 or newer.",
  },
  {
    title: "Your first document",
    href: "/docs/first-document",
    trail: "Guide, Start",
    text: "An editor on a page that keeps what you write, in eleven lines.",
  },
  {
    title: "Write together",
    href: "/docs/write-together",
    trail: "Guide, Write",
    text: "Several people in one document at the same time, each with a name and a colour.",
  },
  {
    title: "Write together",
    heading: "Show who is there",
    href: "/docs/write-together#show-who-is-there",
    trail: "Guide, Write",
    text: "The names of those who have the document open, and where each of them writes.",
  },
  {
    title: "Write together",
    heading: "When the connection breaks off",
    href: "/docs/write-together#when-the-connection-breaks-off",
    trail: "Guide, Write",
    text: "People go on writing. What they wrote is sent as soon as there is a network again.",
  },
  {
    title: "Comments and suggestions",
    href: "/docs/comments",
    trail: "Guide, Write",
    text: "Notes at the edge of the text, and changes that somebody else accepts.",
  },
  {
    title: "Pictures and files",
    href: "/docs/pictures",
    trail: "Guide, Write",
    text: "Where they are stored, how large they may be, and who may see them.",
  },
  {
    title: "Publish a page",
    href: "/docs/publish",
    trail: "Guide, Publish",
    text: "Turn a document into a page with an address that stays the same.",
  },
  {
    title: "Host the server yourself",
    href: "/docs/host",
    trail: "Guide, Run it",
    text: "One program and one folder. What it needs, and how to bring a new version in.",
  },
  {
    title: "Editor",
    href: "/docs/components/editor",
    trail: "Components",
    text: "The text itself, with all its settings.",
  },
  {
    title: "Documents",
    href: "/docs/api/documents",
    trail: "API",
    text: "Make, read, change and delete documents from your server.",
  },
];

/** The entries for the pages that an older version has. */
const indexOf = (folder: string, pages: readonly string[]) =>
  index
    .filter(({ href }) => pages.includes(href.slice("/docs/".length).split("#", 1)[0] ?? ""))
    .map((entry) => ({ ...entry, href: entry.href.replace("/docs", folder) }));

const pages2 = [
  "start",
  "install",
  "first-document",
  "write-together",
  "comments",
  "pictures",
  "publish",
  "host",
  "api/documents",
];
const pages1 = ["start", "install", "first-document", "publish"];

/** The newest first. The address of the open page says which of them people read. */
export const versions: readonly DocsVersion[] = [
  {
    id: "3.2",
    note: "The newest",
    folder: "/docs",
    pages: [
      "start",
      "install",
      "first-document",
      "storage",
      "write-together",
      "comments",
      "pictures",
      "keys",
      "publish",
      "links",
      "export",
      "host",
      "backup",
      "from-2-to-3",
      "components/editor",
      "components/toolbar",
      "api/documents",
      "api/people",
    ],
    index,
  },
  {
    id: "2.8",
    note: "Security fixes until March 2027",
    isOld: true,
    folder: "/docs/2",
    pages: pages2,
    index: indexOf("/docs/2", pages2),
  },
  {
    id: "1.9",
    note: "No longer kept up",
    isOld: true,
    folder: "/docs/1",
    pages: pages1,
    index: indexOf("/docs/1", pages1),
  },
];
