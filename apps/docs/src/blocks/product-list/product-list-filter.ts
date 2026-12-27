import {
  type AddressField,
  addressField,
  type ProductFilterRange,
  type ProductFiltersValue,
  type ProductOption,
  productPrice,
  type ShopProduct,
  type ShopVariant,
} from "glowyx-ui";

/** What people can sort by. The first is the order in which the products were given. */
export const orders = ["suggested", "newest", "price-up", "price-down", "rating"] as const;
export type Order = (typeof orders)[number];

/** A group that comes from the options of the products: its name in the address, and what it is called. */
export interface OptionGroup {
  name: string;
  option: string;
  values: ProductOption["values"];
}

/** "Colour" stands in an address as "colour". */
const nameOf = (option: string) =>
  option
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");

/** All values that the products have for each of these options, each once, in the order they come. */
export function groupsFrom(
  products: readonly ShopProduct[],
  options: readonly string[],
): OptionGroup[] {
  return options.flatMap((option) => {
    const values = new Map<string, ProductOption["values"][number]>();
    for (const product of products)
      for (const { name, values: own } of product.options)
        if (name === option) for (const one of own) values.set(one.value, one);
    // With one value there is nothing to choose.
    return values.size > 1 ? [{ name: nameOf(option), option, values: [...values.values()] }] : [];
  });
}

const isRange = (chosen: ProductFiltersValue[string]): chosen is ProductFilterRange =>
  chosen?.length === 2 && chosen.every((end) => end === null || typeof end === "number");

/** What is chosen in a group of words. An empty list when nothing is. */
const among = (filters: ProductFiltersValue, name: string) =>
  (filters[name] ?? []) as readonly string[];

export const isOn = (chosen: ProductFiltersValue[string]) =>
  isRange(chosen) ? chosen.some((end) => end !== null) : (chosen?.length ?? 0) > 0;

/** How many filters are on, as many as there are chips for them: two colours are two, a price is one. */
export const countOn = (filters: ProductFiltersValue) =>
  Object.values(filters).reduce(
    (sum, chosen) => sum + (isRange(chosen) ? Number(isOn(chosen)) : (chosen?.length ?? 0)),
    0,
  );

/**
 * The variants of a product that are as the filters say, all of them at once: with "blue" and "M" a coat
 * that is there in blue, and in M only in green, isn't one of them. None means it isn't in the list.
 */
export function fitting(
  product: ShopProduct,
  filters: ProductFiltersValue,
  groups: readonly OptionGroup[],
): readonly ShopVariant[] {
  const departments = among(filters, "department");
  if (departments.length > 0 && !departments.includes(product.category)) return [];
  const [least] = among(filters, "rating");
  if (least && (product.rating ?? 0) < Number(least)) return [];
  const [from, to] = isRange(filters.price) ? filters.price : [null, null];
  return product.variants.filter(({ options, price, stock, available }) => {
    if (among(filters, "stock").length > 0 && !(stock > 0 && available !== false)) return false;
    if (from !== null && Number(price) < from) return false;
    if (to !== null && Number(price) > to) return false;
    return groups.every(({ name, option }) => {
      const chosen = among(filters, name);
      return chosen.length === 0 || chosen.includes(options[option] ?? "");
    });
  });
}

/** How many products there would be with this option alone in its group, and the other groups as they are. */
export const countWith = (
  products: readonly ShopProduct[],
  filters: ProductFiltersValue,
  groups: readonly OptionGroup[],
  name: string,
  option: string,
) =>
  products.filter(
    (product) => fitting(product, { ...filters, [name]: [option] }, groups).length > 0,
  ).length;

/** The group that shuts out most: without it there would be the most products. Nothing if none helps. */
export function strictest(
  products: readonly ShopProduct[],
  filters: ProductFiltersValue,
  groups: readonly OptionGroup[],
): { name: string; count: number } | undefined {
  const [best] = Object.keys(filters)
    .filter((name) => isOn(filters[name]))
    .map((name) => {
      const others = { ...filters, [name]: undefined };
      return {
        name,
        count: products.filter((one) => fitting(one, others, groups).length > 0).length,
      };
    })
    .sort((a, b) => b.count - a.count);
  return best && best.count > 0 ? best : undefined;
}

export interface Found {
  product: ShopProduct;
  /** Those that are as the filters say. Its price is the lowest of them. */
  variants: readonly ShopVariant[];
}

/** The products that are as the filters say, in the order that was asked for. */
export function find(
  products: readonly ShopProduct[],
  filters: ProductFiltersValue,
  groups: readonly OptionGroup[],
  order: Order,
): Found[] {
  const found = products
    .map((product) => ({ product, variants: fitting(product, filters, groups) }))
    .filter(({ variants }) => variants.length > 0);
  if (order === "suggested") return found;
  const price = (one: Found) => Number(productPrice(one).value);
  const by: Record<Exclude<Order, "suggested">, (a: Found, b: Found) => number> = {
    newest: (a, b) => b.product.addedAt.localeCompare(a.product.addedAt),
    "price-up": (a, b) => price(a) - price(b),
    "price-down": (a, b) => price(b) - price(a),
    // Five stars from two people say less than 4.7 from a hundred, so among equals the number counts.
    rating: (a, b) =>
      (b.product.rating ?? 0) - (a.product.rating ?? 0) || b.product.reviews - a.product.reviews,
  };
  return found.sort(by[order]);
}

/** Where the slider of prices has its stops: close together where most prices are. */
export function stopsUpTo(highest: number): number[] {
  const stops = [0];
  for (let ten = 1; (stops.at(-1) ?? 0) < highest; ten *= 10)
    for (const step of [ten, 2 * ten, 5 * ten]) {
      // Below ten one step is enough.
      if (step < 10 && step !== 5) continue;
      if ((stops.at(-1) ?? 0) < highest) stops.push(step);
    }
  return stops;
}

const limit = (text: string | undefined) => (text ? Number(text) : null);

/** From and to in an address: "20-80", or "20-" for all from 20 on. */
const priceField: AddressField<ProductFilterRange> = addressField.custom<ProductFilterRange>(
  [null, null],
  {
    parse: (text) => {
      const [, from, to] = /^(\d+(?:\.\d+)?)?-(\d+(?:\.\d+)?)?$/.exec(text) ?? [];
      return from || to ? [limit(from), limit(to)] : undefined;
    },
    format: ([from, to]) => `${from ?? ""}-${to ?? ""}`,
  },
);

/** "At least four stars" takes the place of "at least four and a half": both at once say nothing more. */
const ratingField: AddressField<string[]> = addressField.custom<string[]>([], {
  parse: (text) => (Number(text) > 0 ? [text] : undefined),
  format: ([least = ""]) => least,
});

/** What this list keeps in the address, so that Back, a reload and a link that is passed on show the same. */
export const fieldsFor = (groups: readonly OptionGroup[]) => ({
  department: addressField.list([]),
  ...(Object.fromEntries(groups.map(({ name }) => [name, addressField.list([])])) as Record<
    string,
    AddressField<string[]>
  >),
  price: priceField,
  rating: ratingField,
  stock: addressField.list([]),
  sort: addressField.choice(orders, "suggested"),
  page: addressField.integer(1),
});
