/** Set when the panel stands below a path, such as "/office". */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** The name, here and nowhere else. */
const name = "Spindlewharf";

export const site = {
  name,
  /** Where it stands on the web: for the sitemap, and for links that people share. */
  url: "https://office.spindlewharf.example",
  description: `The inside of ${name}, which sends bicycle parts to workshops: orders, customers, stock and figures.`,
  /** Who says what somebody may see and do: named wherever that is refused. */
  owner: "Maren Quillfeld",
  /** Of the pictures that stand beside a shared link. */
  colour: "#1d4ed8",
  /** What every sum is in. */
  currency: "EUR",
  /** How numbers, sums and days are written. */
  locale: "en-IE",
};

export interface Page {
  title: string;
  /** One sentence for a search engine, and for whoever is sent the link. */
  description: string;
  href: string;
}

/** The address of a path that Next names without what the panel stands below. */
export const addressOf = (path: string) => `${base}${path}`;

const page = (path: `/${string}`, title: string, description: string): Page => ({
  title,
  description,
  href: addressOf(path),
});

/** Every page, once. The menu, the search, the sitemap and all links take the address from here. */
export const pages = {
  start: page(
    "/",
    "Start",
    "What waits for somebody now, how the last weeks went, and what runs low.",
  ),
  orders: page(
    "/orders",
    "Orders",
    "All orders, to search, filter, sort, work through and take along as a file.",
  ),
  order: page(
    "/orders/order",
    "Order",
    "One order: what is in it, where it goes, what has happened to it, and the step that is due.",
  ),
  customers: page(
    "/customers",
    "Customers",
    "The workshops and shops that order, each with its contact, its orders and a note.",
  ),
  products: page(
    "/products",
    "Products",
    "Every part with its price and its stock, and which ones have to be ordered again.",
  ),
  newProduct: page(
    "/products/new",
    "New product",
    "Takes a new part into the range. A half-filled form is kept until you come back.",
  ),
  report: page(
    "/reports",
    "Report",
    "Sales, orders and pieces by month, week, customer or kind of part, to read and to print.",
  ),
  changes: page(
    "/changes",
    "Changes",
    "Who has changed what and when, with a way to take back what was changed here.",
  ),
  settings: page(
    "/settings",
    "Settings",
    "How orders are worked through, when stock counts as low, and how the panel looks here.",
  ),
};

/** For the sitemap and the pictures of shared links. */
export const allPages = (): Page[] => Object.values(pages);

/** One order. `list` is the query of the list it is opened from, so that the next one is known. */
export const orderHref = (id: string, list = "") =>
  `${pages.order.href}?id=${encodeURIComponent(id)}${list && `&${list}`}`;

export const customerHref = (id: string) => `${pages.customers.href}?id=${encodeURIComponent(id)}`;
