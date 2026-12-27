import type { BreadcrumbsEntry, ShopProduct } from "glowyx-ui";
import { goodsPath, pages, site } from "@/content/pages";
import { departments as ourDepartments, locale as ourLocale, ownCurrency } from "@/content/shop";

/** What people read, by the names of the props. */
export const text = {
  title: pages.shelves.title,
  description: "Everything we sell, on one long wall.",
};

/** The way to this page. The last one is the page itself. */
export const trail: readonly BreadcrumbsEntry[] = [
  { label: site.name, href: pages.home.href },
  { label: pages.shelves.title },
];

/** The pages say what stands on each wall. */
export const products: readonly ShopProduct[] = [];

/** What `category` of a product stands for. With products of one department this group isn't there. */
export const departments: readonly { id: string; name: string }[] = ourDepartments;

/** The options of your products that people can filter by, such as `["Size", "Colour"]` for clothes. */
export const options: readonly string[] = ["Colour"];

/** How many stars at least one can ask for. */
export const stars: readonly number[] = [4.5, 4];

/** What stands before a product's own part of the address: "/goods/" makes "/goods/reading-lamp". */
export const path = goodsPath;

/** How many products show at first, and come with each press on the button. */
export const step = 24;

/** What was added on this day or later is called new. */
export const newSince: string | null = null;

export const currency: string = ownCurrency;
export const locale = ourLocale;

const inAll = (count: number) => (count === 1 ? "1 thing" : `${count} things`);

/** The words of controls, and what is said to screen readers. */
export const labels = {
  trail: "Where you are",
  back: (page: string) => `Back to ${page}`,
  goods: "Goods",
  count: inAll,
  isNew: "New here",
  soldOut: "Sold out",
  saving: (saving: string) => `${saving} less`,
  colours: (count: number) => `${count} colours`,
  from: (price: string) => `From ${price}`,
  now: (price: string) => `Now ${price}`,
  was: (price: string) => `Was ${price}`,
  sort: "Sort by",
  sorts: {
    suggested: "As they stand on the wall",
    newest: "Newest first",
    "price-up": "Lowest price first",
    "price-down": "Highest price first",
    rating: "Best rated first",
  },
  filter: "Sort out",
  filterCount: (count: number) => `Sort out (${count})`,
  /** In the panel that opens on a narrow page. */
  filterNote: "The wall stays as it is until you press the button.",
  close: "Close",
  department: "Wall",
  price: "Price",
  priceUpTo: (price: string) => `Up to ${price}`,
  priceFrom: (price: string) => `From ${price}`,
  priceBetween: (from: string, to: string) => `${from} to ${to}`,
  rating: "What buyers say",
  anyRating: "Whatever they say",
  stars: (least: number) => `${least} stars and more`,
  stock: "On the shelf",
  inStock: "Here today",
  /** What Product Filters says by itself. */
  filters: {
    count: inAll,
    chosen: (count: number) => `${count} chosen`,
    more: (count: number) => `Show ${count} more`,
    fewer: "Show fewer",
    /** From fifteen options on, a group has a search. */
    search: (group: string) => `Search in ${group}`,
    clearSearch: "Clear search",
    found: (count: number) => `${count} found`,
    noMatch: (query: string) => `Nothing matches “${query}”.`,
    applied: "Only what is",
    remove: (option: string) => `No longer only: ${option}`,
    clearAll: "Show all again",
    clear: "Clear",
    apply: (results: number | undefined) =>
      results === 0 ? "Nothing matches" : `Show ${inAll(results ?? 0)}`,
    results: (results: number) => (results === 0 ? "Nothing" : inAll(results)),
  },
  /** What Range Filter says by itself. */
  range: {
    from: "From",
    to: "To",
    lowest: "Lowest price",
    highest: "Highest price",
    open: (limit: string, end: "from" | "to") => (end === "from" ? limit : `${limit}+`),
  },
  none: "Nothing on this wall is all of that at once",
  /** Without one filter there would be so many. */
  without: (filter: string, count: number) => `Leave out “${filter}”: ${inAll(count)}`,
  noneDescription: "One of your wishes shuts out the most. Leave it out, or start again.",
  noneAtAll: "This wall is empty at the moment.",
  /** What Load More says by itself. */
  more: {
    load: "Show more",
    loading: "Loading",
    retry: "Try again",
    error: "That didn't load.",
    end: null as string | null,
    count: (loaded: number, total: number | undefined) => `${loaded} of ${total ?? loaded}`,
    added: (added: number, loaded: number | undefined, total: number | undefined) =>
      `${added} more, ${loaded} of ${total} now`,
  },
};
