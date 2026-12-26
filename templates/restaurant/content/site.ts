import type { PlaceFacts } from "glowyx-ui";
import { chairs, hours } from "./house";

/** Set when the site stands below a path, such as "/shop". */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** The name, here and nowhere else. */
const name = "Wickersloe";

export const site = {
  name,
  /** Where it stands on the web: for the sitemap, and for links that people share. */
  url: "https://wickersloe.example",
  description: `${name} cooks on a wood fire for ${chairs} guests at a time. See the card, book a table, or fetch supper home.`,
  email: "table@wickersloe.example",
  /** How soon you answer a letter. */
  reply: "We read our letters every morning that we are open.",
  /** Of the pictures that stand beside a shared link, and of the bar around the page on a phone. */
  colour: "#1c130d",
};

/** Who you are and where. The page of the way, the foot of every page and the search engines take it from here. */
export const place = {
  name,
  kind: "restaurant",
  address: { lines: ["3 Cooper's Row"], city: "Marlhythe", postcode: "QX1 4LT", country: "GB" },
  phone: "+44 1632 960 284",
  email: site.email,
  hours,
  url: site.url,
} satisfies PlaceFacts;

export interface Page {
  /** In the menus and in large letters above the page, so one to three words. */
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
  home: page("/", "Supper under one lamp", site.description),
  menu: page(
    "/menu",
    "The card",
    "Everything the kitchen cooks this week, with its price, and what is in it for whoever has to know.",
  ),
  order: page(
    "/order",
    "Supper to take home",
    "Choose from the dishes that travel well, fetch them or have them brought, and know the minute they are ready.",
  ),
  evenings: page(
    "/events",
    "Evenings",
    "Evenings that are not like the others, with their next dates, their price, and a file for your calendar.",
  ),
  book: page(
    "/book",
    "A table",
    "See which tables are free, take one, and move it or give it back later with nothing but the link.",
  ),
  way: page(
    "/contact",
    "The way here",
    `Where ${name} stands, when it is open, and how to come by train, by bicycle and on foot.`,
  ),
  terms: page(
    "/terms",
    "Tables and orders",
    "What holds when you book a table or order supper: until when you can change your mind, and what it costs.",
  ),
  privacy: page(
    "/privacy",
    "Privacy",
    `What ${name} knows about its guests, what for, and when it is forgotten.`,
  ),
};

/** For the sitemap and the pictures of shared links. */
export const allPages = (): Page[] => Object.values(pages);

/** A table on a certain day, for a link from an evening or from the hours. */
export const tableOn = (day: string) => `${pages.book.href}?day=${day}`;
/** Where somebody finds a booking again. */
export const bookingAt = (code: string) => `${pages.book.href}?booking=${code}`;
