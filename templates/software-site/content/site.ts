import { type Feature, features } from "./features";
import { type Story, stories } from "./stories";

/** Set when the site stands below a path, such as "/shop". */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** The name, here and nowhere else. */
const name = "Loomferry";

export const site = {
  name,
  /** Where it stands on the web: for the sitemap, and for links that people share. */
  url: "https://loomferry.example",
  description: `${name} turns the date of an event into jobs, and gives each one a name and an hour.`,
  email: "hello@loomferry.example",
  /** When you answer, on whichever plan: the page to write to you says it, and the table of the plans. */
  reply: "We answer within one working day.",
  /** How long you keep the plans of somebody who has left. The questions, the terms and the privacy notice say it. */
  keptFor: "thirty days",
  /** Of the pictures that stand beside a shared link, and of the bar around the page on a phone. */
  colour: "#6a3fd6",
};

export interface Page {
  title: string;
  /** One sentence for a search engine, and for whoever is sent the link. */
  description: string;
  href: string;
}

/** The address of a path that Next names without what the site stands below. */
export const addressOf = (path: string) => `${base}${path}`;

const page = (path: `/${string}`, title: string, description: string): Page => ({
  title,
  description,
  href: addressOf(path),
});

/** Every page, once. The menus, the sitemap and all links take the address from here. */
export const pages = {
  home: page("/", "Your whole event on one page", site.description),
  pricing: page(
    "/pricing",
    "Prices",
    "What each plan costs by the month and by the year, and what is in it, line by line.",
  ),
  contact: page(
    "/contact",
    "Contact",
    `Ask before you start, or when something is stuck. ${site.reply}`,
  ),
  news: page(
    "/changelog",
    "What's new",
    `What has changed in ${name}, release by release, and what it means for your next event.`,
  ),
  terms: page(
    "/terms",
    "Terms of use",
    `What you can count on when you plan with ${name}, and what we count on.`,
  ),
  privacy: page(
    "/privacy",
    "Privacy",
    `What ${name} knows about you and your helpers, what for, and when it is deleted.`,
  ),
};

/** The page of each feature in features.ts. */
export const featurePages = Object.fromEntries(
  Object.values(features).map(({ id, title, description }) => [
    id,
    page(`/features/${id}`, title, description),
  ]),
) as Record<Feature["id"], Page>;

/** The page of each story in stories.ts, which tells one piece of news in full. */
export const storyPages = Object.fromEntries(
  Object.values(stories).map(({ id, title, description }) => [
    id,
    page(`/changelog/${id}`, title, description),
  ]),
) as Record<Story["id"], Page>;

/** For the sitemap and the pictures of shared links. */
export const allPages = (): Page[] => [
  ...Object.values(pages),
  ...Object.values(featurePages),
  ...Object.values(storyPages),
];

/** What is new, for feed readers: app/changelog/feed.xml/ writes it. */
export const newsFeed = addressOf("/changelog/feed.xml");

/** Places on a page that others lead to: an `id` there. */
export const places = {
  start: `${pages.home.href}#start`,
  how: `${pages.home.href}#how-it-works`,
  byMail: `${pages.news.href}#by-mail`,
};

/** The form to start with, which knows the plan that somebody has chosen. */
export const startWith = (plan: string) => `${pages.home.href}?plan=${plan}#start`;
