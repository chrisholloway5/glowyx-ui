import { type Feature, features } from "./features";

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
    "Ask before you start, or when something is stuck. We answer within one working day.",
  ),
};

const featurePage = ({ id, title, description }: Feature) =>
  page(`/features/${id}`, title, description);

/** The page of each feature in features.ts. */
export const featurePages = {
  board: featurePage(features.board),
  calendar: featurePage(features.calendar),
  checklists: featurePage(features.checklists),
  places: featurePage(features.places),
} satisfies Record<Feature["id"], Page>;

/** For the sitemap and the pictures of shared links. */
export const allPages = (): Page[] => [...Object.values(pages), ...Object.values(featurePages)];

/** Places on a page that others lead to: an `id` there. */
export const places = {
  start: `${pages.home.href}#start`,
  example: `${pages.home.href}#example`,
};

/** The form to start with, which knows the plan that somebody has chosen. */
export const startWith = (plan: string) => `${pages.home.href}?plan=${plan}#start`;
