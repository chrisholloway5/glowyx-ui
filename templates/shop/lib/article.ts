import type { ProductOption, ShopSize } from "glowyx-ui";
import type { DepartmentId, MakerId } from "../content/shop";

/** One kind of an article: a colour, a size, or both. */
export interface Kind {
  /** Your number for it, as it stands in the stock. Never give one away twice. */
  id: string;
  options: Readonly<Record<string, string>>;
  /** In pounds, with the tax in it. The other currencies follow from it, in lib/prices.ts. */
  price: string;
  /** What it cost before: the lowest price of the last 30 days, as the law has it in many countries. */
  was?: string;
  /** A price of your own in another currency, where the one that is worked out won't do. */
  prices?: Readonly<Record<string, string>>;
  /** How many there were when the page was built. What there is now, the server says. */
  stock: number;
}

/** Something we sell. */
export interface Article {
  /** Its address, /goods/kitchen-broom, and the beginning of the names of its pictures. */
  slug: string;
  name: string;
  department: DepartmentId;
  maker: MakerId;
  /** One or two sentences, for its page and for search engines. */
  short: string;
  /** What you would say across the counter. */
  story: readonly string[];
  options: readonly ProductOption[];
  kinds: readonly Kind[];
  /** How wide and how high it stands there, in centimetres: things are drawn beside each other by it. */
  size: ShopSize;
  facts: readonly { label: string; value: string }[];
  care: readonly string[];
  /** Which rate of tax it has in each country: see `countries` in content/shop.ts. */
  tax: "standard" | "books";
  /** The day it came into the shop. */
  since: `${number}-${number}-${number}`;
  /** How much of it is inside, where the law wants the price of a kilogram or a litre as well. */
  unit?: { unit: "kilogram" | "liter"; sizes: Readonly<Record<string, number>> };
  /** What people take with it: the slugs of other articles. */
  goesWith: readonly string[];
  /** Other words that somebody may look for. */
  also: readonly string[];
}

/** The colours that we paint things in, and those they have by nature. */
export const colours = {
  Beech: "#dcae76",
  Black: "#2f2c2b",
  Blue: "#2f5f8f",
  Green: "#3f6b4c",
  Jute: "#cfae78",
  Natural: "#e6d9ba",
  Red: "#b3372b",
  White: "#f2ede1",
} as const;

/** The option for these colours. */
export const inColours = (...names: (keyof typeof colours)[]): ProductOption => ({
  name: "Colour",
  values: names.map((value) => ({ value, color: colours[value] })),
});

export const inSizes = (...sizes: string[]): ProductOption => ({
  name: "Size",
  values: sizes.map((value) => ({ value })),
});
