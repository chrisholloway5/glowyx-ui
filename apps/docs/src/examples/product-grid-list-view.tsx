"use client";

import {
  MoneyProvider,
  Price,
  ProductCard,
  ProductCardBody,
  ProductCardFooter,
  ProductCardImage,
  ProductCardMedia,
  ProductCardMeta,
  ProductCardTitle,
  ProductGrid,
  ProductGridItem,
  SegmentedControl,
  SegmentedControlItem,
} from "glowyx-ui";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/vase.jpg". */
const picture = (ground: string, shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><path fill="${ground}" d="M0 0h400v500H0z"/><ellipse cx="200" cy="394" rx="120" ry="12" fill="#000" opacity=".1"/>${shapes}</svg>`)}`;

const products = [
  {
    name: "Round mirror",
    price: "119.00",
    about: "In a frame of walnut, 60 cm across",
    src: picture(
      "#efe9e2",
      '<circle cx="200" cy="262" r="112" fill="#cfdbe2" stroke="#8b6f52" stroke-width="18"/><path fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" d="M144 226c10-22 26-36 46-42"/>',
    ),
  },
  {
    name: "Table lamp with a linen shade",
    price: "89.00",
    about: "For a bulb of up to 40 watts, with a switch at the cable",
    src: picture(
      "#dfe5ea",
      '<path fill="#5a6673" d="M192 262h16v112h44v18H148v-18h44z"/><path fill="#f6efdf" d="M150 128h100l44 138H106z"/>',
    ),
  },
  {
    name: "Beeswax candle",
    price: "18.90",
    about: "Burns for about forty hours",
    src: picture(
      "#e9e4f1",
      '<path fill="#d8b45f" d="M158 222h84v170h-84z"/><path stroke="#4c4263" stroke-width="6" d="M200 222v-22"/><path fill="#f0a35c" d="M200 140c18 22 18 38 0 54-18-16-18-32 0-54z"/>',
    ),
  },
];

export default function ProductGridListView() {
  const [view, setView] = useState<"grid" | "list">("list");
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <div className="flex w-full max-w-3xl flex-col gap-6">
        <SegmentedControl aria-label="Show as" size="sm" value={view} onValueChange={setView}>
          <SegmentedControlItem value="grid">Tiles</SegmentedControlItem>
          <SegmentedControlItem value="list">Rows</SegmentedControlItem>
        </SegmentedControl>
        <ProductGrid aria-label="Light in a room" view={view}>
          {products.map(({ name, about, price, src }) => (
            <ProductGridItem key={name}>
              <ProductCard orientation={view === "list" ? "horizontal" : "vertical"}>
                <ProductCardBody>
                  <ProductCardTitle href={`#${name.toLowerCase().replaceAll(" ", "-")}`}>
                    {name}
                  </ProductCardTitle>
                  <ProductCardMeta>{about}</ProductCardMeta>
                </ProductCardBody>
                <ProductCardFooter>
                  <Price value={price} />
                </ProductCardFooter>
                <ProductCardMedia ratio={1}>
                  <ProductCardImage src={src} />
                </ProductCardMedia>
              </ProductCard>
            </ProductGridItem>
          ))}
        </ProductGrid>
      </div>
    </MoneyProvider>
  );
}
