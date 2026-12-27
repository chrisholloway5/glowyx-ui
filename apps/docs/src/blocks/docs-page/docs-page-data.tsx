import type { CalloutProps } from "glowyx-ui";
import type { ReactNode } from "react";

/** A page in the list. The pages under it unfold below it. */
export interface DocsTreePage {
  title: string;
  href: string;
  /** A word beside it, such as "New", "Draft" or "Old". */
  mark?: string;
  pages?: readonly DocsTreePage[];
}

export interface DocsTreeGroup {
  title: string;
  pages: readonly DocsTreePage[];
}

/** What people have to know before they read, such as that the page is out of date. */
export interface DocsNotice {
  tone?: CalloutProps["tone"];
  text: ReactNode;
  link?: { label: string; href: string };
}

export interface DocsHeading {
  id: string;
  label: string;
  /** 2 for a part of the page, 3 for one in it. */
  level?: number;
}

/** The address of the open page. */
export const path = "/docs/write-together";

/** What the pages are a part of. It stands first above the title, on paper too. */
export const handbook = { title: "Guide 3.2", href: "/docs/start" };

export const tree: DocsTreeGroup[] = [
  {
    title: "Start",
    pages: [
      { title: "What Quillfen is", href: "/docs/start" },
      { title: "Install it", href: "/docs/install" },
      { title: "Your first document", href: "/docs/first-document" },
      { title: "How a document is stored", href: "/docs/storage" },
    ],
  },
  {
    title: "Write",
    pages: [
      { title: "Write together", href: "/docs/write-together" },
      { title: "Comments and suggestions", href: "/docs/comments", mark: "New" },
      { title: "Pictures and files", href: "/docs/pictures" },
      { title: "Keyboard shortcuts", href: "/docs/keys" },
    ],
  },
  {
    title: "Publish",
    pages: [
      { title: "Publish a page", href: "/docs/publish" },
      { title: "Links that stay", href: "/docs/links" },
      { title: "Export to PDF and Word", href: "/docs/export", mark: "Draft" },
    ],
  },
  {
    title: "Run it",
    pages: [
      { title: "Host the server yourself", href: "/docs/host" },
      { title: "Back up and restore", href: "/docs/backup" },
      { title: "Move from 2 to 3", href: "/docs/from-2-to-3" },
    ],
  },
];

export const text = {
  title: "Write together",
  lead: "Several people in one document at the same time, each with a name and a colour. Two lines in your editor and one on your server are enough.",
};

/** The headings in the text, in their order. Your Markdown tool can list them. */
export const headings: DocsHeading[] = [
  { id: "turn-it-on", label: "Turn it on" },
  { id: "show-who-is-there", label: "Show who is there" },
  { id: "options", label: "The options", level: 3 },
  {
    id: "same-word",
    label: "What happens when two people change the same word at the same time",
  },
  { id: "connection", label: "When the connection breaks off" },
  { id: "try-it", label: "Try it alone" },
];

export const labels = {
  /** The name of the list of pages, and of the button that opens it on a phone. */
  tree: "Guide",
  skipTree: "Skip the list of pages",
  /** The button beside a page that has pages under it. */
  unfold: "Show pages in",
  close: "Close",
  /** The names of the line above the title and of the list beside the text. */
  trail: "Where you are",
  contents: "On this page",
  /** What a screen reader says before a notice. */
  notice: "Note:",
  /** The two links at the end, where no footer of your own stands. */
  pages: "Pages",
  previous: "Previous",
  next: "Next",
};
