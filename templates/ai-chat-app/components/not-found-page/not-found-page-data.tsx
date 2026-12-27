import { NotFoundIllustration } from "glowyx-ui";
import type { ReactNode } from "react";
import { papers } from "@/content/papers";
import { fileHref, pages as ourPages, site } from "@/content/site";
import type { PageLink } from "./not-found-page-guess";

export const text = {
  code: "404",
  title: "We can't find this page",
  description: "The address has a typing mistake, or the page has moved.",
};

/** What a screen reader says, and what stands on buttons and above lists. */
export const labels = {
  asked: "The address you asked for:",
  guess: "Did you mean",
  removed: (date: string) => `We took this page down on ${date}.`,
  instead: "In its place:",
  search: "Search all pages",
  clear: "Clear the search",
  find: "Search",
  popular: "Pages that are there",
  ours: "You came by a link of our own, so the mistake is ours.",
  letter: "A link that leads nowhere",
  back: "Back to the page before",
};

/** For a sample alone. While it is `undefined`, the page takes the address from the window. */
export const address: string | undefined = undefined;

const { start, chats, files, settings } = ourPages;

export const popular: readonly PageLink[] = [start, chats, files, settings];

/** All pages that a mistyped address may have meant. A conversation can't be guessed: only its browser knows it. */
export const pages: readonly PageLink[] = [
  ...popular,
  ourPages.privacy,
  ...papers.map(({ id, name }) => ({ title: name, href: fileHref(id) })),
];

export interface RemovedPage {
  href: string;
  /** The day it went, such as "2026-06-30". */
  date: string;
  /** What does its job now. */
  instead?: PageLink;
}

/** Pages that you took down on purpose. */
export const removed: readonly RemovedPage[] = [];

export interface SearchAction {
  /** The page that shows what was found. */
  action: string;
  /** What the words are called in its address: `q` for `/search?q=lights`. */
  name: string;
}
/** The search of the conversations needs a browser that has some, so there is none here. */
export const search: SearchAction | null = null;

export interface Action {
  label: string;
  href: string;
}
export const action: Action = { label: start.title, href: start.href };
/** For somebody who came by a link of yours. A letter begins with both addresses. */
export const report: Action = { label: "Tell us", href: `mailto:${site.email}` };

export const picture = <NotFoundIllustration className="h-auto w-full" />;
/** For `look="picture"`, which isn't used here. */
export const scene: ReactNode = null;

/** How the day is written on which a page went. */
export const locale = site.locale;
