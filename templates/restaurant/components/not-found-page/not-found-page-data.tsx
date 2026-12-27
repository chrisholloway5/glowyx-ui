import { NotFoundIllustration } from "glowyx-ui";
import type { ReactNode } from "react";
import { money } from "@/content/house";
import { pages as ourPages, site } from "@/content/site";
import type { PageLink } from "./not-found-page-guess";

export const text = {
  code: "404",
  title: "No table at this address",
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
  popular: "What most people look for",
  ours: "You came by a link on our own site, so the mistake is ours.",
  letter: "A link that leads nowhere",
  back: "Back to the page before",
};

/** For a sample alone. While it is `undefined`, the page takes the address from the window. */
export const address: string | undefined = undefined;

/** Up to ten. */
export const popular: readonly PageLink[] = [
  ourPages.menu,
  ourPages.book,
  ourPages.order,
  ourPages.way,
];

/** All pages that a mistyped address may have meant. */
export const pages: readonly PageLink[] = Object.values(ourPages);

export interface RemovedPage {
  href: string;
  /** The day it went, such as "2026-06-30". */
  date: string;
  /** What does its job now. */
  instead?: PageLink;
}

/**
 * Pages that you took down on purpose, so that an old link still leads on:
 * `{ href: addressOf("/christmas"), date: "2027-01-06", instead: pages.evenings }`.
 */
export const removed: readonly RemovedPage[] = [];

export interface SearchAction {
  /** The page that shows what was found. */
  action: string;
  /** What the words are called in its address: `q` for `/search?q=lights`. */
  name: string;
}
/** Where your search is, if you have one: `{ action: "/search", name: "q" }`. */
export const search: SearchAction | null = null;

export interface Action {
  label: string;
  href: string;
}
export const action: Action = { label: "To the first page", href: ourPages.home.href };
/** For somebody who came by a link of yours. A letter begins with both addresses. */
export const report: Action = { label: "Tell us", href: `mailto:${site.email}` };

export const picture = <NotFoundIllustration className="h-auto w-full" />;
/** For `look="picture"`: a photo or a drawing that fills the window. */
export const scene: ReactNode = null;

/** How the day is written on which a page went. */
export const locale = money.locale;
