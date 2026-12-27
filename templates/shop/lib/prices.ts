import { fromMinor, multiplyMoney, type ShopProduct, type ShopVariant, toMinor } from "glowyx-ui";
import {
  type Country,
  type CountryCode,
  type Currency,
  countries,
  currencies,
  ownCurrency,
} from "../content/shop";

export const countryOf = (code: CountryCode | string | undefined): Country =>
  countries.find((each) => each.code === code) ?? countries[0];

/** A price in pounds as one in another currency: by your rate, and to the next step that looks like a price. */
export function priceIn(price: string, currency: Currency): string {
  if (currency === ownCurrency) return price;
  const { rate, step } = currencies[currency];
  const raw = toMinor(multiplyMoney(price, rate, currency), currency);
  const one = toMinor(step, currency);
  // What costs something never becomes free by rounding.
  const steps = raw > 0 ? Math.max(1, Math.round(raw / one)) : 0;
  return fromMinor(steps * one, currency);
}

export interface Priced {
  /** In pounds. */
  price: string;
  was?: string | undefined;
  /** Prices of its own, by currency. */
  prices?: Readonly<Record<string, string>> | undefined;
}

/** What a kind costs in a currency, and what it cost before. A price of its own goes before one that is worked out. */
export function pricesOf(
  { price: own, was: before, prices }: Priced,
  currency: Currency,
): { price: string; was?: string } {
  const price = prices?.[currency] ?? priceIn(own, currency);
  if (!before) return { price };
  const was = priceIn(before, currency);
  // A price of its own may leave nothing of the reduction.
  return toMinor(was, currency) > toMinor(price, currency) ? { price, was } : { price };
}

/** An article as lists and pages take it. Its prices are in pounds, with those of its own beside them. */
export type ShelfProduct = Omit<ShopProduct, "variants"> & {
  variants: readonly (ShopVariant & Pick<Priced, "prices">)[];
};

/** What the server says of a kind at this moment. */
export interface Live {
  price: string;
  was?: string | undefined;
  stock: number;
}

/** The same article in the money of a country, with what the server said of it, where it was asked. */
export const inMoney = (
  product: ShelfProduct,
  currency: Currency,
  live?: Readonly<Record<string, Live>>,
): ShopProduct => ({
  ...product,
  variants: product.variants.map(({ prices, ...variant }) => {
    const now = live?.[variant.id];
    const { price, was } = now ?? pricesOf({ ...variant, prices }, currency);
    const stock = now?.stock ?? variant.stock;
    return { id: variant.id, options: variant.options, price, was, stock, available: stock > 0 };
  }),
});
