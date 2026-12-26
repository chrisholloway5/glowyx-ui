import type { ReactNode } from "react";

/** A page in the list of all pages. Pages under it are counted too. */
export interface HomeTreePage {
  title: string;
  href: string;
  pages?: readonly HomeTreePage[];
}

/** The same groups as in Documentation Page, each with a line on what it is for. */
export interface HomeSubject {
  title: string;
  lead?: string;
  pages: readonly HomeTreePage[];
}

/** A place in the guide. Its title and its address come from `tree`, by the last part of the address. */
export interface HomePlace {
  page: string;
  /** A heading on the page, by its id. */
  at?: string;
}

export interface HomeStep extends HomePlace {
  /** What people have once they are through. */
  text?: string;
  minutes?: number;
}

export interface HomeQuestion extends HomePlace {
  question: string;
}

export interface HomeChoice extends HomePlace {
  label: string;
}

export interface HomeChange extends HomePlace {
  /** The day, such as "2026-11-30". */
  date: string;
  text?: string;
  isNew?: boolean;
}

export interface HomeHelp {
  title: string;
  href: string;
  text?: ReactNode;
}

export const locale = "en-GB";

/** The list that Documentation Page has. In your site both take it from one file. */
export const tree: HomeSubject[] = [
  {
    title: "Start",
    lead: "From nothing to a page that keeps what people write.",
    pages: [
      { title: "What Quillfen is", href: "/docs/start" },
      { title: "Install it", href: "/docs/install" },
      { title: "Your first document", href: "/docs/first-document" },
      { title: "How a document is stored", href: "/docs/storage" },
    ],
  },
  {
    title: "Write",
    lead: "What people can do in the text, alone and together.",
    pages: [
      { title: "Write together", href: "/docs/write-together" },
      { title: "Comments and suggestions", href: "/docs/comments" },
      { title: "Pictures and files", href: "/docs/pictures" },
      { title: "Keyboard shortcuts", href: "/docs/keys" },
    ],
  },
  {
    title: "Publish",
    lead: "Bring a finished text to where it is read.",
    pages: [
      { title: "Publish a page", href: "/docs/publish" },
      { title: "Links that stay", href: "/docs/links" },
      { title: "Export to PDF and Word", href: "/docs/export" },
    ],
  },
  {
    title: "Run it",
    lead: "Your own server, and what to do when something goes wrong.",
    pages: [
      { title: "Host the server yourself", href: "/docs/host" },
      { title: "Back up and restore", href: "/docs/backup" },
      { title: "Move from 2 to 3", href: "/docs/from-2-to-3" },
    ],
  },
];

export const text = {
  title: "Build with Quillfen",
  lead: "An editor for shared documents that you put into your own app. This is its guide.",
};

/** Below the search: what people type most often. */
export const questions: HomeQuestion[] = [
  { question: "Is anything lost without a network?", page: "write-together", at: "connection" },
  { question: "Who may open a document?", page: "write-together", at: "options" },
  { question: "How do I move from version 2?", page: "from-2-to-3" },
];

export const steps: HomeStep[] = [
  { page: "start", text: "What it does for you, and what it leaves to you.", minutes: 3 },
  { page: "install", text: "One package and one style sheet.", minutes: 2 },
  { page: "first-document", text: "An editor that keeps what you write.", minutes: 8 },
  { page: "write-together", text: "Two people in one document.", minutes: 7 },
];

/** The pages most looked up, and the day on which somebody counted them. */
export const top: { counted: string | null; pages: HomePlace[] } = {
  counted: "2026-12-01",
  pages: [
    { page: "keys" },
    { page: "write-together", at: "options" },
    { page: "storage" },
    { page: "export" },
    { page: "host" },
  ],
};

export const choices: HomeChoice[] = [
  { label: "React", page: "install", at: "react" },
  { label: "Vue", page: "install", at: "vue" },
  { label: "Svelte", page: "install", at: "svelte" },
  { label: "Plain JavaScript", page: "install", at: "javascript" },
];

/** What changed in the guide, the newest first. */
export const changes: HomeChange[] = [
  {
    page: "comments",
    date: "2026-12-18",
    text: "Suggestions can be taken one by one.",
    isNew: true,
  },
  { page: "write-together", date: "2026-11-30", text: "What happens to changes made offline." },
  { page: "backup", date: "2026-11-21", text: "How to bring back a single document." },
];

export const help: HomeHelp[] = [
  {
    title: "Ask in the forum",
    href: "/forum",
    text: "Most questions have an answer within a day.",
  },
  { title: "Report a mistake", href: "/report", text: "In the editor or in this guide." },
];

export const labels = {
  search: "Search the guide",
  searchHint: "What do you want to know?",
  send: "Search",
  clear: "Clear search",
  /** The name of the links below the search, for a screen reader. */
  questions: "Often asked",
  /** Where nobody has read a page yet, and where somebody has. Each is followed by the title of a page. */
  begin: "New here? Begin with",
  goOn: "You last read",
  start: "New here",
  startLead: (minutes: string) => `In this order it takes about ${minutes} minutes.`,
  minutes: (count: string) => `${count} min`,
  /** Read out behind a step whose page somebody has opened. */
  opened: "Opened before",
  top: "I know my way",
  topLead: "The pages most looked up.",
  counted: "Counted on",
  choices: "Begin with",
  subjects: "All subjects",
  /** Unfolds the pages of a subject beyond the first four. */
  more: (count: string) => `${count} more pages`,
  changes: "New in the guide",
  isNew: "New page",
  help: "Where people help",
};
