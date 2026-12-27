import { addressOf, paper } from "@/content/paper";
import type { PageLink } from "./not-found-page-guess";

export const text = {
  code: "404",
  title: "This page has gone under",
  description:
    "The address has a typing mistake, or it was never here. Nothing is lost: it’s all in the archive.",
};

/** What a screen reader says, and what stands on buttons and above lists. */
export const labels = {
  asked: "The address you asked for:",
  guess: "Did you mean",
  removed: (date: string) => `We took this page down on ${date}.`,
  instead: "In its place:",
  search: "Search the archive",
  clear: "Clear the search",
  find: "Search",
  popular: "What most people look for",
  ours: "You came by a link on our own site, so the mistake is ours.",
  letter: "A link that leads nowhere",
  back: "Back to the page before",
};

/** The page takes it from the window. */
export const address: string | undefined = undefined;

/** Shown below the search, and all that somebody without scripts gets. */
export const popular: readonly PageLink[] = [
  {
    title: "The front page",
    href: addressOf("/"),
    description: "What came out today, and the cover",
  },
  {
    title: "The archive",
    href: addressOf("/archive"),
    description: "Every piece by year, with a search that looks inside",
  },
  {
    title: "Letters by mail",
    href: addressOf("/letters"),
    description: "Several letters, one address",
  },
  { title: "Who makes it", href: addressOf("/about"), description: "And how to tell us something" },
];

/** Every other page comes from /pages.json, as soon as somebody stands here. */
export const pages: readonly PageLink[] = popular;

export interface RemovedPage {
  href: string;
  /** The day it went, such as "2026-06-30". */
  date: string;
  /** What does its job now. */
  instead?: PageLink;
}

/** Pages that you took down on purpose. We take none down: we put them right. */
export const removed: readonly RemovedPage[] = [];

export interface SearchAction {
  /** The page that shows what was found. */
  action: string;
  /** What the words are called in its address: `q` for `/search?q=lights`. */
  name: string;
}

export const search: SearchAction = { action: addressOf("/archive"), name: "find" };

export interface Action {
  label: string;
  href: string;
}

export const action: Action = { label: "To the front page", href: addressOf("/") };
/** For somebody who came by a link of yours. A letter begins with both addresses. */
export const report: Action = { label: "Tell us", href: `mailto:${paper.email}` };

export const picture = undefined;
/** For `look="picture"`. */
export const scene = undefined;

/** How the day is written on which a page went. */
export const locale: string = paper.locale;
