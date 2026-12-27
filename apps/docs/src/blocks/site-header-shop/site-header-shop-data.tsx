import { SampleLogo, type ShopPhoto } from "glowyx-ui";
import type { ReactNode } from "react";

export interface ShopLink {
  label: string;
  href: string;
}

export interface Department extends ShopLink {
  /**
   * The sorts in it. Four or five are read at a glance, and the department's own page has the rest. Without
   * any it is a plain link to that page.
   */
  sorts: readonly ShopLink[];
  /** The last link of the panel, to the whole department. */
  all: string;
  /** Beside the name on a phone. Your photograph: `{ src: "/bowls.webp", alt: "" }`. */
  picture?: ShopPhoto | undefined;
}

export interface Suggestion extends ShopLink {
  /** Beside the name, such as "From €24.00". */
  note?: string | undefined;
  /** A small one that fills its square: `<img src="/bowl.webp" alt="" className="size-full object-cover" />`. */
  picture?: ReactNode;
}

/** What comes up below the search while somebody types: goods, and places in the shop. */
export interface SuggestionGroup {
  label: string;
  items: readonly Suggestion[];
}

/** Asks your server. Pass `signal` on to `fetch`, so that an answer nobody waits for any more is dropped. */
export type Suggest = (request: {
  query: string;
  signal: AbortSignal;
}) => Promise<readonly SuggestionGroup[]>;

/** An `img` with the name as its `alt` does as well. */
export const brand: ReactNode = <SampleLogo name="Pellwick" mark={13} />;

const sorts = (id: string, ...names: readonly string[]): readonly ShopLink[] =>
  names.map((label) => ({
    label,
    href: `/c/${id}/${label.toLowerCase().replace(/[^a-z]+/g, "-")}`,
  }));

/** In the order in which people ask for them: on a narrow page the last ones go to "More". */
export const departments: readonly Department[] = [
  {
    label: "Bowls and mugs",
    href: "/c/bowls",
    picture: { good: "bowl", view: "front", color: "#1e4c3a", alt: "" },
    sorts: sorts("bowls", "Everyday bowls", "Mugs and cups", "Mixing bowls", "Serving bowls"),
    all: "All bowls and mugs",
  },
  {
    label: "Lamps",
    href: "/c/lamps",
    picture: { good: "lamp", view: "front", color: "#bb6543", alt: "" },
    sorts: sorts("lamps", "Reading lamps", "Floor lamps", "For the bedside", "For the workbench"),
    all: "All lamps",
  },
  {
    label: "Blankets and linen",
    href: "/c/linen",
    picture: { good: "blanket", view: "front", color: "#a73447", alt: "" },
    sorts: sorts("linen", "Wool blankets", "Cotton blankets", "Towels", "Tablecloths"),
    all: "All blankets and linen",
  },
  {
    label: "Chairs",
    href: "/c/chairs",
    picture: { good: "chair", view: "front", color: "#506d41", alt: "" },
    sorts: sorts("chairs", "Dining chairs", "Kitchen chairs", "Armchairs", "Chairs for children"),
    all: "All chairs",
  },
  {
    label: "From the kitchen",
    href: "/c/kitchen",
    picture: { good: "bread", view: "front", color: "#c3955e", alt: "" },
    sorts: sorts("kitchen", "Bread", "Fruit", "Soup in jars", "Books about cooking"),
    all: "All from the kitchen",
  },
  {
    label: "Garden and outdoors",
    href: "/c/garden",
    picture: { good: "plant", view: "front", color: "#f4f2ea", alt: "" },
    sorts: sorts("garden", "Plants", "Pots", "Bottles", "Bicycles"),
    all: "All for outdoors",
  },
  {
    label: "Clothes, shoes and bags",
    href: "/c/clothes",
    picture: { good: "coat", view: "front", color: "#295f8a", alt: "" },
    sorts: sorts("clothes", "Coats and jackets", "Shirts", "Shoes", "Bags"),
    all: "All clothes, shoes and bags",
  },
];

/** Stands apart at the end of the row, in the colour of the brand. `null` when nothing is reduced. */
export const sale: ShopLink | null = { label: "Sale", href: "/sale" };

export const account: ShopLink | null = { label: "Account", href: "/account" };
export const saved: ShopLink | null = { label: "Saved", href: "/saved" };

export const labels = {
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
  /** The search: its name, and what stands in it while it is empty. */
  search: "Search the shop",
  clear: "Clear the search",
  suggestions: (count: number) => (count === 1 ? "1 suggestion" : `${count} suggestions`),
  /** The last suggestion, which leads to the page with the results. */
  allFor: (query: string) => `All results for “${query}”`,
  departments: "Departments",
  /** The word for the departments that have no room in the row. */
  more: "More",
  menu: "Menu",
  close: "Close the menu",
  /** The second part of the menu on a phone. */
  yours: "Yours",
  /** Under the icon. */
  cart: "Cart",
  /** The name of that button, which is read out too when the count changes. `undefined`: nobody knows yet. */
  cartName: (count: number | undefined) =>
    count === undefined
      ? "Cart"
      : count === 0
        ? "Cart, empty"
        : `Cart, ${count} ${count === 1 ? "item" : "items"}`,
};
