import {
  type BreadcrumbsEntry,
  type ShopDepartment,
  type ShopProduct,
  sampleProducts,
  sampleShop,
} from "glowyx-ui";

/** What people read, by the names of the props. */
export const text = {
  title: "Everything in the shop",
  description: "Bowls, lamps, blankets and what goes with them, sent within three working days.",
};

/** The way to this page. The last one is the page itself. */
export const trail: readonly BreadcrumbsEntry[] = [
  { label: "Home", href: "/" },
  { label: "All goods" },
];

/** Yours come from your shop system. Shop Data shows how to turn an answer of it into these. */
export const products: readonly ShopProduct[] = sampleProducts;

/** What `category` of a product stands for. With products of one department this group isn't there. */
export const departments: readonly Pick<ShopDepartment, "id" | "name">[] =
  sampleShop.departments.map(({ id, name }) => ({ id, name }));

/** The options of your products that people can filter by, such as `["Size", "Colour"]` for clothes. */
export const options: readonly string[] = ["Colour"];

/** How many stars at least one can ask for. */
export const stars: readonly number[] = [4.5, 4];

/** What stands before a product's own part of the address: "/goods/" makes "/goods/reading-lamp". */
export const path = "/goods/";

/** How many products show at first, and come with each press on the button. */
export const step = 12;

/** What was added on this day or later is called new. */
export const newSince = "2026-01-01";

export const currency = "EUR";
export const locale = "en-IE";

const inAll = (count: number) => (count === 1 ? "1 product" : `${count} products`);

/** The words of controls, and what is said to screen readers. */
export const labels = {
  trail: "The way here",
  back: (page: string) => `Back to ${page}`,
  goods: "Products",
  count: inAll,
  isNew: "New",
  soldOut: "Sold out",
  saving: (saving: string) => `${saving} less`,
  colours: (count: number) => `${count} colours`,
  from: (price: string) => `From ${price}`,
  now: (price: string) => `Now ${price}`,
  was: (price: string) => `Was ${price}`,
  sort: "Sort by",
  sorts: {
    suggested: "Our order",
    newest: "Newest first",
    "price-up": "Lowest price first",
    "price-down": "Highest price first",
    rating: "Best rated first",
  },
  filter: "Filter",
  filterCount: (count: number) => `Filter (${count})`,
  /** In the panel that opens on a narrow page. */
  filterNote: "Nothing changes until you show them.",
  close: "Close",
  department: "Department",
  price: "Price",
  priceUpTo: (price: string) => `Up to ${price}`,
  priceFrom: (price: string) => `From ${price}`,
  priceBetween: (from: string, to: string) => `${from} to ${to}`,
  rating: "Rating",
  anyRating: "Any rating",
  stars: (least: number) => `${least} stars and more`,
  stock: "Availability",
  inStock: "In stock",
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
    applied: "Filters in use",
    remove: (option: string) => `Remove filter: ${option}`,
    clearAll: "Clear all",
    clear: "Clear",
    apply: (results: number | undefined) =>
      results === 0 ? "Nothing matches" : `Show ${inAll(results ?? 0)}`,
    results: (results: number) => (results === 0 ? "No products" : inAll(results)),
  },
  /** What Range Filter says by itself. */
  range: {
    from: "From",
    to: "To",
    lowest: "Lowest price",
    highest: "Highest price",
    open: (limit: string, end: "from" | "to") => (end === "from" ? limit : `${limit}+`),
  },
  none: "Nothing here is all of that at once",
  /** Without one filter there would be so many. */
  without: (filter: string, count: number) => `Leave out “${filter}”: ${inAll(count)}`,
  noneDescription: "One of your filters shuts out the most. Leave it out, or start again.",
  noneAtAll: "There is nothing in this department at the moment.",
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
