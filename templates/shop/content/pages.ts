import type { WeeklyHours } from "glowyx-ui";
import { closedDays, departments, timeZone } from "./shop";

/**
 * What every page may know of the site: its name, its pages, their addresses. The assortment isn't in here, since what
 * a browser imports it has to load, and that would be all articles on every page.
 */

/** Set when the site stands below a path, such as "/shop". */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** The name, here and nowhere else. */
const name = "Pailwick";

const nineToFive = { start: "09:00", end: "17:00" };

export const site = {
  name,
  /** Where it stands on the web: for the sitemap, and for links that people share. */
  url: "https://pailwick.example",
  description: `${name} sells brooms, buckets, baskets and soap that seven workshops make by hand. Sent in a day, sent back within thirty.`,
  email: "counter@pailwick.example",
  phone: "+44 1632 960 417",
  /** When somebody picks it up: in words, and for the footer, which says whether that is now. */
  phoneHours: "Monday to Friday, 9 to 5",
  phoneWeek: {
    timeZone,
    week: { 1: [nineToFive], 2: [nineToFive], 3: [nineToFive], 4: [nineToFive], 5: [nineToFive] },
    // On the days on which nothing leaves nobody is there either.
    overrides: closedDays.map((date) => ({ date, spans: [] })),
  } satisfies WeeklyHours as WeeklyHours,
  /** When the counter is open, for whoever fetches something. */
  counterHours: "Monday to Saturday, 10 to 5",
  address: { lines: ["4 Towpath Yard"], city: "Quillbeck", postcode: "QX7 3PB", country: "GB" },
  /** Of the pictures beside a shared link, and of the bar around the page on a phone. White words stand on it. */
  colour: "#27466e",
};

export interface Page {
  /** One to three words, for the menus and the title. */
  title: string;
  /** One sentence for a search engine, and for whoever is sent the link. */
  description: string;
  href: string;
}

/** The address of a path that Next names without what the site stands below. */
export const addressOf = (path: string) => `${base}${path}`;

export const pageAt = (path: `/${string}`, title: string, description: string): Page => ({
  title,
  description,
  href: addressOf(path),
});

/** Every page that isn't made from a list. The menus, the sitemap and all links take the address from here. */
export const pages = {
  home: pageAt("/", "Brooms, buckets and all that", site.description),
  shelves: pageAt(
    "/shelves",
    "All shelves",
    "Everything we sell on one long wall, by department, colour, maker and price. Type what you need, and the rest steps aside.",
  ),
  cart: pageAt(
    "/cart",
    "Your basket",
    "What you have put aside, with delivery and tax for your country already in the sum.",
  ),
  checkout: pageAt(
    "/checkout",
    "The till",
    "Your address, how it comes, how you pay. No account, no questions that have nothing to do with a parcel.",
  ),
  thanks: pageAt(
    "/orders/thanks",
    "Thank you",
    "Your order is with us. Its number, what happens next, and when it will be at the door.",
  ),
  orders: pageAt(
    "/orders",
    "My orders",
    "Every order made on this device, and any other one by its number and your address: follow it, order it again, send it back.",
  ),
  order: pageAt(
    "/orders/order",
    "Where is it?",
    "Where your parcel is by now, and when it will be at the door.",
  ),
  giveBack: pageAt(
    "/orders/return",
    "Send something back",
    "Choose what doesn't suit you and what you want instead. Thirty days, and the label is on us.",
  ),
  delivery: pageAt(
    "/delivery",
    "Delivery and returns",
    "What a parcel costs to your country, when it is there, and how something comes back to us if it has to.",
  ),
  terms: pageAt(
    "/terms",
    "Terms",
    `What holds when you buy something from ${name}: the price, the parcel, your right to change your mind.`,
  ),
  privacy: pageAt(
    "/privacy",
    "Privacy",
    `What ${name} keeps about you and what for, how long that is, and who else gets to see it.`,
  ),
};

/** The page of one wall. */
export const shelfPage = (id: string): Page | undefined => {
  const department = departments.find((each) => each.id === id);
  return (
    department &&
    pageAt(
      `/shelves/${department.id}`,
      department.name,
      `${department.text} With filters for colour, maker and price.`,
    )
  );
};

/** The beginning of the address of every article. */
export const goodsPath = addressOf("/goods/");
