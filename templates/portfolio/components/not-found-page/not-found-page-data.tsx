import { SamplePicture } from "glowyx-ui";
import { FallenSheet } from "@/components/fallen-sheet";
import { allPages, menu, pages as ours, site } from "@/content/site";
import type { PageLink } from "./not-found-page-guess";

export const text = {
  code: "404",
  title: "Nothing hangs here",
  description: "The address has a typing mistake, or I have taken the page down.",
};

/** What a screen reader says, and what stands on buttons and above lists. */
export const labels = {
  asked: "The address you asked for:",
  guess: "Did you mean",
  removed: (date: string) => `I took this page down on ${date}.`,
  instead: "In its place:",
  search: "Search all pages",
  clear: "Clear the search",
  find: "Search",
  popular: "What there is",
  ours: "You came by a link on this site, so the mistake is mine.",
  letter: "A link that leads nowhere",
  back: "Back to the page before",
};

/** The page takes the address from the window. Write one here to see what it says about it. */
export const address: string | undefined = undefined;

/** Shown below. */
export const popular: readonly PageLink[] = menu;

/** All pages that a mistyped address may have meant. */
export const pages: readonly PageLink[] = allPages();

export interface RemovedPage {
  href: string;
  /** The day it went, such as "2026-06-30". */
  date: string;
  /** What does its job now. */
  instead?: PageLink;
}

/** Pages that you took down on purpose: `{ href: addressOf("/work/an-old-one"), date: "2026-06-30" }`. */
export const removed: readonly RemovedPage[] = [];

export interface SearchAction {
  /** The page that shows what was found. */
  action: string;
  /** What the words are called in its address: `q` for `/search?q=lights`. */
  name: string;
}
/** This site has no search. */
export const search: SearchAction | null = null;

export interface Action {
  label: string;
  href: string;
}
export const action: Action = { label: "To the first page", href: ours.home.href };
/** For somebody who came by a link of yours. A letter begins with both addresses. */
export const report: Action = { label: "Tell me", href: `mailto:${site.email}` };

export const picture = <FallenSheet />;
/** For `look="picture"`. */
export const scene = <SamplePicture scene="stage" label="" />;

/** How the day is written on which a page went. */
export { locale } from "@/content/words";
