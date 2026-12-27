import type { ShopPhoto, ShopPrice, ShopProduct } from "./shop-data.js";
import type { ChosenOptions } from "./variant-options.js";

/*
 * What sections ask a product. Apart from Shop Data, whose goods and orders would come along into every shop that has
 * long had its own.
 */

/**
 * The pictures that go with what is chosen: those that show it, and those that go with everything. All
 * of them when no picture fits, since a page without a picture helps nobody.
 */
export function productPhotos(
  product: Pick<ShopProduct, "pictures">,
  chosen: ChosenOptions,
): readonly ShopPhoto[] {
  const fitting = product.pictures.filter(({ shows = {} }) =>
    Object.entries(shows).every(([name, value]) => !chosen[name] || chosen[name] === value),
  );
  return fitting.length > 0 ? fitting : product.pictures;
}

/**
 * The lowest price of what is chosen, of those that can be had if any can: a list that shows the price of
 * a size nobody can buy leads people on.
 */
export function productPrice(
  product: Pick<ShopProduct, "variants">,
  chosen: ChosenOptions = {},
): ShopPrice {
  const fitting = product.variants.filter(({ options }) =>
    Object.entries(chosen).every(([name, value]) => !value || options[name] === value),
  );
  const there = fitting.filter(({ available, stock }) => available !== false && stock > 0);
  const among = there.length > 0 ? there : fitting.length > 0 ? fitting : product.variants;
  const sorted = [...among].sort((a, b) => Number(a.price) - Number(b.price));
  const [lowest, highest] = [sorted[0], sorted.at(-1)];
  return {
    value: lowest?.price ?? "0",
    ...(lowest?.was ? { was: lowest.was } : undefined),
    from: lowest?.price !== highest?.price,
    isSoldOut: there.length === 0,
  };
}
