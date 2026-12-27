import { MissingStep } from "@/components/missing-step";
import { addressOf } from "@/content/address";
import { email } from "@/content/office";
import type { PageLink } from "./not-found-page-guess";

export const text = {
  code: "404",
  title: "There is a step missing here",
  description: "The address has a slip in it, or we have taken the page down.",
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

/**
 * Only for the sample, so that you see what it does. Make it `undefined`, and the page takes the address
 * from the window.
 */
export const address: string | undefined = undefined;

/** Shown below the search. */
export const popular: readonly PageLink[] = [];

/** All pages that a mistyped address may have meant. Those above belong to them as well. */
export const pages: readonly PageLink[] = [];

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

export const search: SearchAction | null = null;

export interface Action {
  label: string;
  href: string;
}

export const action: Action = { label: "To the first page", href: addressOf("/") };

/** For somebody who came by a link of yours. A letter begins with both addresses. */
export const report: Action = { label: "Tell us", href: `mailto:${email}` };

export const picture = <MissingStep />;

/** For `look="picture"`. */
export const scene = null;

/** How the day is written on which a page went. */
export { locale } from "@/content/words";
