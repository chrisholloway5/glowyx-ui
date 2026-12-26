import type { ReactNode } from "react";
import { addressOf, email, folderOf, newest } from "@/content/product";
import type { PageLink } from "./not-found-page-guess";

export const text = {
  code: "404",
  title: "This sheet isn't in the drawer",
  description: "The address has a typing mistake, or the sheet has moved.",
};

/** What a screen reader says, and what stands on buttons and above lists. */
export const labels = {
  asked: "The address you asked for:",
  guess: "Did you mean",
  removed: (date: string) => `We took this sheet out on ${date}.`,
  instead: "In its place:",
  search: "Search all sheets",
  clear: "Clear the search",
  find: "Search",
  popular: "What most people look for",
  ours: "You came by a link on our own site, so the mistake is ours.",
  letter: "A link that leads nowhere",
  back: "Back to the page before",
};

/** For a sample alone. While it is `undefined`, the page takes the address from the window. */
export const address: string | undefined = undefined;

const sheet = (path: string) => addressOf(`${folderOf(newest.id)}/${path}`);

/** Up to ten. When one of them leads nowhere, the build stops and says so. */
export const popular: readonly PageLink[] = [
  {
    title: "First plot",
    href: sheet("start/first-plot"),
    description: "From the box to a circle on paper",
  },
  {
    title: "Plot an SVG file",
    href: sheet("guides/plot-an-svg-file"),
    description: "Out of any drawing program",
  },
  {
    title: "When a line is missing",
    href: sheet("guides/when-a-line-is-missing"),
    description: "The pen skips, or nothing moves",
  },
  {
    title: "Commands",
    href: sheet("reference/commands"),
    description: "All of them, with their options",
  },
];

/** What a mistyped address may have meant beside the sheets, which the page adds by itself. */
export const pages: readonly PageLink[] = [
  { title: "First page", href: addressOf("/") },
  { title: "What's new", href: addressOf("/changelog") },
];

export interface RemovedPage {
  href: string;
  /** The day it went, such as "2026-06-30". */
  date: string;
  /** What does its job now. */
  instead?: PageLink;
}

/**
 * Sheets that you took out or renamed, so that an old link still leads on:
 * `{ href: sheet("guides/layers"), date: "2026-10-27", instead: { title: "…", href: sheet("…") } }`.
 */
export const removed: readonly RemovedPage[] = [];

export interface SearchAction {
  /** The page that shows what was found. */
  action: string;
  /** What the words are called in its address: `q` for `/search?q=lights`. */
  name: string;
}
/** The search is in the strip at the top, so this page needs none. */
export const search: SearchAction | null = null;

export interface Action {
  label: string;
  href: string;
}
export const action: Action = { label: "To the first page", href: addressOf("/") };
/** For somebody who came by a link of yours. A letter begins with both addresses. */
export const report: Action = { label: "Tell us", href: `mailto:${email}` };

/** An empty drawer for sheets of paper, half open. */
export const picture = (
  <svg viewBox="0 0 240 170" className="drawing h-auto w-full" aria-hidden="true">
    <path d="M20 40l34-26h132l34 26zM20 40h200v26H20zM20 114h200v26H20z" />
    <path d="M20 66h200v48H20z" />
    <path
      className="ink"
      d="M8 74h224l-14 40H22zM100 92h40v9h-40zM106 50h28v3a6 6 0 0 1-6 6h-16a6 6 0 0 1-6-6zM106 124h28v3a6 6 0 0 1-6 6h-16a6 6 0 0 1-6-6z"
    />
  </svg>
);
/** For `look="picture"`: a photo or a drawing that fills the window. */
export const scene: ReactNode = null;

/** How the day is written on which a sheet went. */
export const locale = "en-US";
