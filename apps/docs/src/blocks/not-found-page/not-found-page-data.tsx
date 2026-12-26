import { NotFoundIllustration, SamplePicture } from "glowyx-ui";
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
  popular: "What most people look for",
  ours: "You came by a link on our own site, so the mistake is ours.",
  letter: "A link that leads nowhere",
  back: "Back to the page before",
};

/**
 * Only for the sample, so that you see what it does. Make it `undefined`, and the page takes the address
 * from the window.
 */
export const address: string | undefined = "/guides/prnit-the-day-plan";

/** Shown below the search. */
export const popular: readonly PageLink[] = [
  { title: "Prices", href: "/pricing", description: "Three plans, and what is in each" },
  {
    title: "Print the day plan",
    href: "/guides/print-the-day-plan",
    description: "One sheet for the door, to be read from two steps away",
  },
  {
    title: "Invite your helpers",
    href: "/guides/invite-your-helpers",
    description: "They need a link, and no account",
  },
  {
    title: "Bring last year's list",
    href: "/guides/bring-a-list",
    description: "Names, jobs and times out of a table",
  },
  { title: "Write to us", href: "/contact", description: "We answer within one working day" },
];

/** All pages that a mistyped address may have meant. Those above belong to them as well. */
export const pages: readonly PageLink[] = [
  ...popular,
  { title: "Share a plan", href: "/guides/share-a-plan" },
  { title: "Count your guests", href: "/guides/count-your-guests" },
  { title: "Work without a connection", href: "/guides/work-offline" },
  { title: "What's new", href: "/changelog" },
];

export interface RemovedPage {
  href: string;
  /** The day it went, such as "2026-06-30". */
  date: string;
  /** What does its job now. */
  instead?: PageLink;
}

/** Pages that you took down on purpose. */
export const removed: readonly RemovedPage[] = [
  {
    href: "/plans/club",
    date: "2026-06-30",
    instead: { title: "The plan House", href: "/pricing" },
  },
];

export interface SearchAction {
  /** The page that shows what was found. */
  action: string;
  /** What the words are called in its address: `q` for `/search?q=lights`. */
  name: string;
}
export const search: SearchAction = { action: "#search", name: "q" };

export interface Action {
  label: string;
  href: string;
}
export const action: Action = { label: "To the start page", href: "#start" };
/** For somebody who came by a link of yours. A letter begins with both addresses. */
export const report: Action = { label: "Tell us", href: "mailto:hello@loomferry.example" };

export const picture = <NotFoundIllustration className="h-auto w-full" />;
/** For `look="picture"`. */
export const scene = <SamplePicture scene="stage" label="" />;

/** How the day is written on which a page went. */
export const locale = "en-US";
