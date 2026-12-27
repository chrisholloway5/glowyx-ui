import type { ShopProduct } from "glowyx-ui";
import { goodsPath } from "@/content/pages";
import { locale as ourLocale, ownCurrency } from "@/content/shop";

/** What people read, by the names of the props. Each page passes its own, so these are for a shelf without any. */
export const text = {
  title: "Goes well with it",
  description: "What others take along. Nobody pays to stand here.",
};

export const more: { label: string; href: string } | null = null;

/** The pages say what stands on each shelf. */
export const products: readonly ShopProduct[] = [];

export const path = goodsPath;

/** What was added on this day or later is called new. `null` calls none so. */
export const newSince: string | null = null;

export const currency: string = ownCurrency;
export const locale = ourLocale;

/** The words of badges, prices and controls. */
export const labels = {
  isNew: "New here",
  soldOut: "Sold out",
  saving: (saving: string) => `${saving} less`,
  from: (price: string) => `From ${price}`,
  now: (price: string) => `Now ${price}`,
  was: (price: string) => `Was ${price}`,
  previous: "Back",
  next: "On",
};
