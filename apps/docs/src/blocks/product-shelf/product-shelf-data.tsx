import { type ShopProduct, sampleProducts } from "glowyx-ui";

/** What people read, by the names of the props. */
export const text = {
  title: "Goes well with the reading lamp",
  description: "What others put beside it. Nobody pays to stand here.",
};

export const more: { label: string; href: string } | null = {
  label: "All for the desk",
  href: "/desk",
};

const chosen = ["mug", "soup-book", "herb-pot", "drinking-bottle", "wool-blanket", "bedside-lamp"];

/** Yours come from your shop system. Shop Data shows how to turn an answer of it into these. */
export const products: readonly ShopProduct[] = chosen.flatMap((id) =>
  sampleProducts.filter((product) => product.id === id),
);

/** What stands before a product's own part of the address: "/goods/" makes "/goods/reading-lamp". */
export const path = "/goods/";

/** What was added on this day or later is called new. */
export const newSince = "2026-01-01";

export const currency = "EUR";
export const locale = "en-IE";

/** The words of badges, prices and controls. */
export const labels = {
  isNew: "New",
  soldOut: "Sold out",
  saving: (saving: string) => `${saving} less`,
  from: (price: string) => `From ${price}`,
  now: (price: string) => `Now ${price}`,
  was: (price: string) => `Was ${price}`,
  previous: "Back",
  next: "On",
};
