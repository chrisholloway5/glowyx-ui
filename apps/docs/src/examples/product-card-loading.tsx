"use client";

import {
  Button,
  MoneyProvider,
  Price,
  ProductCard,
  ProductCardBody,
  ProductCardFooter,
  ProductCardImage,
  ProductCardMedia,
  ProductCardSkeleton,
  ProductCardTitle,
} from "glowyx-ui";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/mug.jpg". */
const picture = (color: string, shape: string, shadow: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><path fill="#eceae5" d="M0 0h400v500H0z"/><path fill="${color}" fill-rule="evenodd" d="${shape}"/><path opacity=".18" d="${shadow}"/></svg>`)}`;

const products = [
  {
    name: "Mug",
    id: "mug",
    price: "14.00",
    src: picture(
      "#5e9a76",
      "M110 180h160v160c0 40-160 40-160 0zM270 205h30c50 0 50 100 0 100h-30v-20h26c26 0 26-60 0-60h-26z",
      "M110 180h160v14H110z",
    ),
  },
  {
    name: "Notebook",
    id: "notebook",
    price: "9.50",
    src: picture(
      "#b5645c",
      "M110 110h180v280H110z",
      "M110 110h24v280h-24zM160 160h100v10H160zM160 184h70v10h-70z",
    ),
  },
  {
    name: "Plant pot",
    id: "pot",
    price: "22.00",
    src: picture(
      "#a88a5c",
      "M120 260h160l-20 140H140zM196 260c-70-30-80-100-46-150 40 30 54 90 46 150zM204 260c-6-70 24-130 72-140 10 60-16 120-72 140z",
      "M120 260h160l-3 20H123z",
    ),
  },
];

export default function ProductCardLoading() {
  const [loading, setLoading] = useState(true);
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <div className="flex w-full max-w-2xl flex-col items-start gap-6">
        <ul aria-busy={loading} className="grid w-full grid-cols-2 gap-5 sm:grid-cols-3">
          {products.map(({ name, id, price, src }) =>
            loading ? (
              <ProductCardSkeleton key={name} render={<li />} variant="outlined" ratio={1} />
            ) : (
              <ProductCard key={name} render={<li />} variant="outlined">
                <ProductCardBody>
                  <ProductCardTitle href={`#${id}`}>{name}</ProductCardTitle>
                </ProductCardBody>
                <ProductCardFooter>
                  <Price value={price} />
                </ProductCardFooter>
                <ProductCardMedia ratio={1}>
                  <ProductCardImage src={src} />
                </ProductCardMedia>
              </ProductCard>
            ),
          )}
        </ul>
        <Button variant="outline" onClick={() => setLoading(!loading)}>
          {loading ? "Show the products" : "Load again"}
        </Button>
      </div>
    </MoneyProvider>
  );
}
