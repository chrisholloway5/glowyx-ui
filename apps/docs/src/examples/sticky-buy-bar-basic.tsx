"use client";

import { AddToCartButton, Image, Price, StickyBuyBar } from "glowyx-ui";
import { useRef, useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours is a file: "/shirt.jpg". */
const shirt = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#dfe5ee" d="M0 0h160v160H0z"/><path fill="#6f86a8" fill-rule="evenodd" d="M60 34l-30 14-12 34 18 8 6-12v52h76V78l6 12 18-8-12-34-30-14c-6 10-34 10-40 0z"/></svg>`)}`;

const facts = [
  ["Cloth", "Linen, 180 g"],
  ["Cut", "Straight, true to size"],
  ["Buttons", "Mother of pearl"],
  ["Care", "Wash at 40 degrees, hang to dry"],
  ["Made in", "Guimarães, Portugal"],
  ["Delivery", "2 to 3 days"],
  ["Returns", "Free for 30 days"],
];

export default function StickyBuyBarBasic() {
  const target = useRef<HTMLDivElement>(null);
  // Both buttons add to one number.
  const [quantity, setQuantity] = useState(0);
  const button = (
    <AddToCartButton itemName="Linen shirt" quantity={quantity} onQuantityChange={setQuantity} />
  );
  const price = <Price value="48.00" currency="EUR" locale="en-IE" />;
  return (
    // Stands for the screen of a phone. Scroll in it.
    <div className="relative w-full max-w-xs overflow-hidden rounded-2xl border border-border bg-background">
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard */}
      <section aria-label="Product page" tabIndex={0} className="h-104 overflow-y-auto">
        <Image src={shirt} alt="" shape="square" className="h-56 w-full" />
        <div className="flex flex-col gap-4 p-5 pb-24">
          <div>
            <h3 className="font-semibold text-xl">Linen shirt</h3>
            {price}
          </div>
          <div ref={target}>{button}</div>
          <p className="text-muted-foreground text-sm leading-6">
            Light enough for a summer in town, and heavy enough to keep its shape. The cloth gets
            softer with every wash.
          </p>
          <dl className="divide-y divide-border text-sm">
            {facts.map(([name, value]) => (
              <div key={name} className="flex justify-between gap-6 py-3">
                <dt className="text-muted-foreground">{name}</dt>
                <dd className="text-end">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      {/* On a page of yours, leave out from and strategy. */}
      <StickyBuyBar
        target={target}
        from="always"
        strategy="absolute"
        product={{
          name: "Linen shirt",
          detail: "Blue, M",
          image: shirt,
          price,
        }}
        action={button}
      />
    </div>
  );
}
