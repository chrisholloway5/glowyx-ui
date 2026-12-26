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
  ProductCardTitle,
  ProductGrid,
  ProductGridCount,
  ProductGridEmpty,
  ProductGridItem,
  SegmentedControl,
  SegmentedControlItem,
} from "glowyx-ui";
import { useEffect, useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/vase.jpg". */
const picture = (ground: string, shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><path fill="${ground}" d="M0 0h400v500H0z"/><ellipse cx="200" cy="394" rx="120" ry="12" fill="#000" opacity=".1"/>${shapes}</svg>`)}`;

const products = [
  {
    name: "Clay vase",
    price: "38.00",
    room: "table",
    src: picture(
      "#ece4da",
      '<path fill="#b8755a" d="M172 130h56v52c0 30 62 50 62 118 0 56-40 92-90 92s-90-36-90-92c0-68 62-88 62-118z"/>',
    ),
  },
  {
    name: "Serving bowl",
    price: "24.50",
    room: "table",
    src: picture(
      "#e3e8e0",
      '<path fill="#66806f" d="M82 250h236c0 78-44 126-88 134v8h-60v-8c-44-8-88-56-88-134z"/><ellipse cx="200" cy="250" rx="118" ry="24" fill="#4f6758"/>',
    ),
  },
  {
    name: "Stoneware mug",
    price: "14.50",
    room: "table",
    src: picture(
      "#ece7ee",
      '<path fill="none" stroke="#5f7386" stroke-width="18" d="M262 272h22a34 34 0 010 68h-22"/><path fill="#7a8fa3" d="M130 240h136v116a36 36 0 01-36 36h-64a36 36 0 01-36-36z"/>',
    ),
  },
  {
    name: "Table lamp with a linen shade",
    price: "89.00",
    room: "light",
    src: picture(
      "#dfe5ea",
      '<path fill="#5a6673" d="M192 262h16v112h44v18H148v-18h44z"/><path fill="#f6efdf" d="M150 128h100l44 138H106z"/>',
    ),
  },
  {
    name: "Beeswax candle",
    price: "18.90",
    room: "light",
    src: picture(
      "#e9e4f1",
      '<path fill="#d8b45f" d="M158 222h84v170h-84z"/><path stroke="#4c4263" stroke-width="6" d="M200 222v-22"/><path fill="#f0a35c" d="M200 140c18 22 18 38 0 54-18-16-18-32 0-54z"/>',
    ),
  },
  {
    name: "Round mirror",
    price: "119.00",
    room: "wall",
    src: picture(
      "#efe9e2",
      '<circle cx="200" cy="262" r="112" fill="#cfdbe2" stroke="#8b6f52" stroke-width="18"/><path fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" d="M144 226c10-22 26-36 46-42"/>',
    ),
  },
];

export default function ProductGridFiltering() {
  const [room, setRoom] = useState("all");
  const [answer, setAnswer] = useState(room);

  // Your server would take its time as well, and be asked again when somebody goes on choosing.
  useEffect(() => {
    const timer = setTimeout(() => setAnswer(room), 900);
    return () => clearTimeout(timer);
  }, [room]);

  const found = products.filter((product) => answer === "all" || product.room === answer);
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <div className="flex w-full max-w-3xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl aria-label="Kind" value={room} onValueChange={setRoom}>
            <SegmentedControlItem value="all">All</SegmentedControlItem>
            <SegmentedControlItem value="table">Table</SegmentedControlItem>
            <SegmentedControlItem value="light">Light</SegmentedControlItem>
            <SegmentedControlItem value="floor">Floor</SegmentedControlItem>
          </SegmentedControl>
          <ProductGridCount loaded={found.length} total={found.length} />
        </div>
        <ProductGrid
          aria-label="For the home"
          density="compact"
          busy={answer !== room}
          empty={
            <ProductGridEmpty
              title="Nothing for the floor yet"
              description="The rugs come in spring. Everything else is here."
            >
              <Button variant="outline" onClick={() => setRoom("all")}>
                Show everything
              </Button>
            </ProductGridEmpty>
          }
        >
          {found.map(({ name, price, src }) => (
            <ProductGridItem key={name}>
              <ProductCard size="sm">
                <ProductCardBody>
                  <ProductCardTitle href={`#${name.toLowerCase().replaceAll(" ", "-")}`}>
                    {name}
                  </ProductCardTitle>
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
      </div>
    </MoneyProvider>
  );
}
