"use client";

import { AddToCartButton, Image, Price, StickyBuyBar } from "glowyx-ui";
import { useRef } from "react";

/** Drawn here so that nothing has to be loaded. Yours is a file: "/lamp.jpg". */
const lamp = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#dfe5ee" d="M0 0h160v160H0z"/><path fill="#6f86a8" fill-rule="evenodd" d="M58 36h44l16 44H42zM76 80h8v40h20v8H56v-8h20z"/></svg>`)}`;

const reviews = [
  ["Lies", "It lights the whole table and doesn't blind anybody."],
  ["Tomás", "The arm stays where you put it, also after a year."],
  ["Aiko", "The switch is on the cord, which is where I want it."],
  ["Ben", "Smaller than I thought, and all the better for it."],
];

export default function StickyBuyBarTop() {
  const target = useRef<HTMLDivElement>(null);
  const price = <Price value="129.00" currency="EUR" locale="en-IE" />;
  return (
    // Stands for the window. Scroll in it.
    <div className="relative w-full overflow-hidden rounded-xl border border-border bg-background">
      <header className="flex h-14 items-center border-border border-b px-5 font-semibold">
        Nord Lamps
      </header>
      <div className="relative overflow-hidden">
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard */}
        <section aria-label="Product page" tabIndex={0} className="h-80 overflow-y-auto">
          <div className="flex flex-wrap items-center gap-6 p-5">
            <Image src={lamp} alt="" shape="rounded" className="size-40 rounded-xl" />
            <div className="flex flex-col items-start gap-3">
              <h3 className="font-semibold text-xl">Desk lamp</h3>
              {price}
              <div ref={target}>
                <AddToCartButton itemName="Desk lamp" />
              </div>
            </div>
          </div>
          <ul className="divide-y divide-border px-5">
            {reviews.map(([name, text]) => (
              <li key={name} className="py-5">
                <p className="font-medium">{name}</p>
                <p className="mt-1 text-muted-foreground text-sm">{text}</p>
              </li>
            ))}
          </ul>
        </section>
        <StickyBuyBar
          target={target}
          side="top"
          from="always"
          strategy="absolute"
          product={{ name: "Desk lamp", image: lamp, price }}
          action={<AddToCartButton itemName="Desk lamp" />}
        />
      </div>
    </div>
  );
}
