"use client";

import type { ComponentProps } from "react";
import { ProductShelf } from "@/components/product-shelf/product-shelf";
import { inMoney, type ShelfProduct } from "@/lib/prices";
import { useCountry } from "@/lib/use-country";

export interface WallShelfProps extends Omit<ComponentProps<typeof ProductShelf>, "products"> {
  products: readonly ShelfProduct[];
}

/** A shelf whose prices are in the money of the country that somebody has chosen. */
export function WallShelf({ products, ...props }: WallShelfProps) {
  const { country } = useCountry();
  return (
    <ProductShelf
      look="board"
      {...props}
      currency={country.currency}
      products={products.map((product) => inMoney(product, country.currency))}
    />
  );
}
