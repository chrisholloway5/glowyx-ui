import type { InstantLike, PlainDate, ShopProduct } from "glowyx-ui";
import type { ReactNode } from "react";
import { goodsPath } from "@/content/pages";
import { locale as ourLocale, timeZone as ourTimeZone, ownCurrency } from "@/content/shop";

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

/** Those of this shop stand in content/campaigns.tsx. Their pictures would weigh on every page from here. */
export const campaigns: readonly Campaign[] = [];

/** What stands there when none of them runs. `null` leaves the section out. */
export const fallback: Campaign | null = null;

/** The moment by which it is decided what runs: the clock of the server that draws it. */
export const now: InstantLike | undefined = undefined;
export const timeZone = ourTimeZone;

/** What stands before a product's own part of the address. */
export const path = goodsPath;
export const currency: string = ownCurrency;
export const locale = ourLocale;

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
