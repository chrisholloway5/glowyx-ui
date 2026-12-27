import {
  type InstantLike,
  type PlainDate,
  SHOP_NOW,
  ShopPicture,
  type ShopProduct,
  sampleProducts,
  sampleShop,
} from "glowyx-ui";
import type { ReactNode } from "react";

export interface Campaign {
  /** A word or two above the title: "Until spring". */
  kicker?: ReactNode | undefined;
  title: ReactNode;
  description: ReactNode;
  /** What it leaves out and what a crossed-out price was. It stands here, and not only in the footer. */
  terms?: ReactNode | undefined;
  /** Says where it leads: "See the winter glazes". */
  action: { label: string; href: string };
  /** Your photograph, `<img src="/winter.webp" alt="" />`, or your framework's image. */
  picture: ReactNode;
  /** The first and the last day on which it runs, in the time zone of the shop. */
  from?: PlainDate | undefined;
  until?: PlainDate | undefined;
  /** A few of the goods that it is about. */
  products?: readonly ShopProduct[] | undefined;
}

/** What people read, by the names of the props. The title stands above two campaigns only. */
export const text = { title: "On at the moment" };

const those = (...ids: string[]) =>
  ids.flatMap((id) => sampleProducts.filter((product) => product.id === id));

/** One of them, or two beside each other with `look="pair"`. Those that aren't running aren't drawn. */
export const campaigns: readonly Campaign[] = [
  {
    kicker: "New this winter",
    title: "Three glazes that we only fire until March",
    description:
      "Frost, plum and pine for bowls and mugs. In spring the kiln goes back to the lighter ones.",
    terms: "Made to order in one to three working days.",
    action: { label: "See the winter glazes", href: "/winter" },
    picture: (
      <ShopPicture picture={{ good: "bowl", view: "in-use", color: "var(--chart-2)", alt: "" }} />
    ),
    until: "2026-02-28",
    products: those("everyday-bowl", "mug", "serving-bowl"),
  },
  {
    kicker: "Winter sale",
    title: "Last winter's coats and bags for a third less",
    description: "What is left of them, in the sizes that are left. They won't be made again.",
    terms:
      "Crossed-out prices are the lowest of the 30 days before the sale. Gift cards are left out.",
    action: { label: "See what is reduced", href: "/sale" },
    picture: (
      <ShopPicture picture={{ good: "coat", view: "in-use", color: "var(--chart-4)", alt: "" }} />
    ),
    from: "2026-01-07",
    until: "2026-01-31",
    products: those("field-jacket", "city-bag"),
  },
];

/** What stands there when none of them runs. `null` leaves the section out. */
export const fallback: Campaign | null = null;

/** The day the samples are told from. Delete this line, and it is the clock of your server. */
export const now: InstantLike | undefined = SHOP_NOW;
export const timeZone = sampleShop.timeZone;

/** What stands before a product's own part of the address. */
export const path = "/goods/";
export const currency = "EUR";
export const locale = "en-IE";

export const labels = {
  goods: "Some of them",
  soldOut: "Sold out",
  lastDay: (day: string) => `Until ${day}`,
  from: (price: string) => `From ${price}`,
  now: (price: string) => `Now ${price}`,
  was: (price: string) => `Was ${price}`,
  /** The arrows of the row of goods, which show to people with a mouse. */
  previous: "Back",
  next: "On",
};
