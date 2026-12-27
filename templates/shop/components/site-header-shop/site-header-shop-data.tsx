import type { ShopPhoto } from "glowyx-ui";
import type { ReactNode } from "react";
import { addressOf, pages, shelfPage, site } from "@/content/pages";
import { departments as walls } from "@/content/shop";
import { things } from "@/content/words";

export interface ShopLink {
  label: string;
  href: string;
}

export interface Department extends ShopLink {
  /** The sorts in it. Four or five are read at a glance, and the department's own page has the rest. */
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

/** So long, and a name stands on one line beside the buttons of a phone, also where letters are twice as large. */
const isShort = site.name.length <= 14;

/** The name as it stands on the sign above the door. A long one is painted smaller, and on more lines. */
export const brand: ReactNode = (
  <span
    className={`font-bold font-sign text-enamel ${
      isShort
        ? "whitespace-nowrap text-[min(1.5rem,7vw)]/8 md:text-3xl/9"
        : "wrap-anywhere block text-balance text-[min(1rem,4.5vw)]/5 md:max-w-[min(16rem,30vw)] md:text-xl/6"
    }`}
  >
    {site.name}
  </span>
);

/** The walls, with what people come for: both stand in content/shop.ts. */
export const departments: readonly Department[] = walls.flatMap(({ id, name, thumb, jobs }) => {
  const page = shelfPage(id);
  if (!page) return [];
  return [
    {
      label: name,
      href: page.href,
      picture: { src: addressOf(thumb), alt: "", width: 800, height: 1000 },
      sorts: jobs.map(({ label, search }) => ({
        label,
        href: `${page.href}?${new URLSearchParams({ q: search })}`,
      })),
      all: `All of “${name}”`,
    },
  ];
});

/** Stands apart at the end of the row, in the colour of the brand. `null` when nothing is reduced. */
export const sale: ShopLink | null = null;

/** Nobody has an account here. This leads to the orders, which this device knows. */
export const account: ShopLink | null = { label: pages.orders.title, href: pages.orders.href };
export const saved: ShopLink | null = null;

export const labels = {
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
  /** The search: its name, and what stands in it while it is empty. */
  search: "What do you need it for?",
  clear: "Empty the field",
  suggestions: things,
  /** The last suggestion, which leads to the page with the results. */
  allFor: (query: string) => `Everything for “${query}”`,
  departments: "Walls",
  /** The word for the departments that have no room in the row. */
  more: "More",
  menu: "Menu",
  close: "Close the menu",
  /** The second part of the menu on a phone. */
  yours: "Yours",
  /** Under the icon. */
  cart: "Basket",
  /** The name of that button, which is read out too when the count changes. `undefined`: nobody knows yet. */
  cartName: (count: number | undefined) =>
    count === undefined ? "Basket" : count === 0 ? "Basket, empty" : `Basket, ${things(count)}`,
};
