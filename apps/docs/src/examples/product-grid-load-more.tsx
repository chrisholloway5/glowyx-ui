"use client";

import {
  MoneyProvider,
  Price,
  ProductCard,
  ProductCardBody,
  ProductCardFooter,
  ProductCardImage,
  ProductCardMedia,
  ProductCardTitle,
  ProductGrid,
  ProductGridItem,
  ProductGridMore,
} from "glowyx-ui";
import { useState } from "react";

const colours = [
  ["moss", "#6f8f78", "49.00"],
  ["clay", "#b4694c", "49.00"],
  ["ink", "#3f4a63", "54.00"],
  ["ochre", "#c99a3f", "49.00"],
  ["plum", "#77506f", "54.00"],
  ["stone", "#9a9890", "45.00"],
] as const;

/** Drawn here so that nothing has to be loaded. Yours are files. */
const blanket = (color: string, stripe: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><path fill="#eceae5" d="M0 0h400v400H0z"/><path fill="${color}" d="M90 125h220c14 0 14 50 0 50 14 0 14 50 0 50 14 0 14 50 0 50H90c-14 0-14-50 0-50-14 0-14-50 0-50-14 0-14-50 0-50z"/><path fill="${stripe}" d="M250 125h22v150h-22z"/><path opacity=".18" d="M90 172h220v5H90zM90 222h220v5H90z"/></svg>`)}`;

/** Eighteen blankets, which your server would have. */
const all = ["plain", "with a pale stripe", "with a dark stripe"].flatMap((kind, index) =>
  colours.map(([colour, color, price]) => ({
    name: `Wool blanket in ${colour}, ${kind}`,
    price,
    src: blanket(color, [color, "#f3efe6", "#2f3138"][index] ?? color),
  })),
);

export default function ProductGridLoadMore() {
  const [products, setProducts] = useState(all.slice(0, 6));
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ProductGrid
        aria-label="Blankets"
        density="compact"
        maxColumns={4}
        more={
          <ProductGridMore
            loaded={products.length}
            total={all.length}
            hasMore={products.length < all.length}
            onLoadMore={async () => {
              await new Promise((done) => setTimeout(done, 700));
              setProducts((last) => all.slice(0, last.length + 6));
            }}
          />
        }
      >
        {products.map(({ name, price, src }) => (
          <ProductGridItem key={name}>
            <ProductCard size="sm">
              <ProductCardBody>
                <ProductCardTitle href="#blanket">{name}</ProductCardTitle>
              </ProductCardBody>
              <ProductCardFooter>
                <Price value={price} size="sm" />
              </ProductCardFooter>
              <ProductCardMedia ratio={1}>
                <ProductCardImage src={src} />
              </ProductCardMedia>
            </ProductCard>
          </ProductGridItem>
        ))}
      </ProductGrid>
    </MoneyProvider>
  );
}
