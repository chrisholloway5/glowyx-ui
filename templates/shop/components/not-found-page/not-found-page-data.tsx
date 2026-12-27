import type { ReactNode } from "react";
import { addressOf, pages as ourPages, shelfPage, site } from "@/content/pages";
import { departments, locale as ourLocale } from "@/content/shop";
import type { PageLink } from "./not-found-page-guess";

export const text = {
  code: "404",
  title: "There is nothing on this hook",
  description: "The address has a slip in it, or we have hung the thing somewhere else.",
};

/** What a screen reader says, and what stands on buttons and above lists. */
export const labels = {
  asked: "The address you asked for:",
  guess: "Did you mean",
  removed: (date: string) => `We took this page down on ${date}.`,
  instead: "In its place:",
  search: "Look through everything we have",
  clear: "Empty the field",
  find: "Look",
  popular: "The five walls",
  ours: "You came by a link of our own, so the slip is ours.",
  letter: "A link that leads nowhere",
  back: "Back to where you were",
};

/** The page takes the address from the window. */
export const address: string | undefined = undefined;

/** Shown below the search. */
export const popular: readonly PageLink[] = departments.flatMap(({ id, name, text }) => {
  const page = shelfPage(id);
  return page ? [{ title: name, href: page.href, description: text }] : [];
});

/** All pages that a mistyped address may have meant. The articles come from the list of the search, once it is there. */
export const pages: readonly PageLink[] = [...popular, ...Object.values(ourPages)].map(
  ({ title, href }) => ({ title, href }),
);

export interface RemovedPage {
  href: string;
  /** The day it went, such as "2026-06-30". */
  date: string;
  /** What does its job now. */
  instead?: PageLink;
}

/** Articles that you don't sell any more, with what takes their place: `{ href: addressOf("/goods/…"), date, instead }`. */
export const removed: readonly RemovedPage[] = [];

export interface SearchAction {
  /** The page that shows what was found. */
  action: string;
  /** What the words are called in its address: `q` for `/search?q=lights`. */
  name: string;
}
export const search: SearchAction = { action: ourPages.shelves.href, name: "q" };

export interface Action {
  label: string;
  href: string;
}
export const action: Action = { label: "Into the shop", href: ourPages.home.href };
/** For somebody who came by a link of yours. A letter begins with both addresses. */
export const report: Action = { label: "Tell us", href: `mailto:${site.email}` };

/** It sweeps up what is left. */
export const picture: ReactNode = (
  // biome-ignore lint/performance/noImgElement: a drawing of a few kilobytes
  <img
    src={addressOf("/goods/dustpan-red.svg")}
    alt=""
    width={320}
    height={260}
    className="h-auto w-full"
  />
);
/** For `look="picture"`. */
export const scene: ReactNode = null;

export const locale = ourLocale;
