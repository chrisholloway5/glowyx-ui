"use client";

import { AddToCartButton, Price, SampleGood, StickyBuyBar, Toggle, ToggleGroup } from "glowyx-ui";
import { useRef, useState } from "react";

export default function StickyBuyBarChoiceMissing() {
  const [size, setSize] = useState<string>();
  const target = useRef<HTMLDivElement>(null);
  const sizes = useRef<HTMLDivElement>(null);
  const button = (
    <AddToCartButton
      itemName="Canvas shoes"
      availability={size ? "available" : "choose"}
      labels={{ choose: "Choose a size" }}
      // The focus takes the page along with it.
      onUnavailablePress={() => sizes.current?.querySelector("button")?.focus()}
    />
  );
  return (
    // Stands for the screen of a phone. Scroll in it.
    <div className="relative w-full max-w-xs overflow-hidden rounded-2xl border border-border bg-background">
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard */}
      <section aria-label="Product page" tabIndex={0} className="h-100 overflow-y-auto">
        <div ref={target} className="flex flex-col items-start gap-4 p-5">
          <h3 className="font-semibold text-xl">Canvas shoes</h3>
          <ToggleGroup
            ref={sizes}
            aria-label="Size"
            variant="outline"
            value={size ? [size] : []}
            onValueChange={([next]) => setSize(next)}
          >
            {["38", "39", "40", "41"].map((each) => (
              <Toggle key={each} value={each}>
                {each}
              </Toggle>
            ))}
          </ToggleGroup>
          {button}
        </div>
        <SampleGood good="shoe" className="h-64 w-full" />
        <p className="p-5 pb-24 text-muted-foreground text-sm leading-6">
          Cotton canvas on a sole of natural rubber. They run a little large: between two sizes,
          take the smaller one. The insole comes out, so that it can dry after a walk in the rain.
        </p>
      </section>
      <StickyBuyBar
        target={target}
        from="always"
        strategy="absolute"
        inset
        product={{
          name: "Canvas shoes",
          detail: size ? `Size ${size}` : "No size",
          price: <Price value="79.00" currency="EUR" locale="en-IE" />,
        }}
        action={button}
      />
    </div>
  );
}
