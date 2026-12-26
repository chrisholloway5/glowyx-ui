"use client";

import {
  BuyBox,
  BuyBoxAction,
  BuyBoxOptions,
  BuyBoxPrice,
  BuyBoxStock,
  BuyBoxTitle,
  Image,
  StickyBuyBar,
  useBuyBox,
} from "glowyx-ui";
import { type RefObject, useRef } from "react";

/** Drawn here so that nothing has to be loaded. Yours are files: "/shirt-blue.jpg". */
const shirt = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#e6e8ec" d="M0 0h160v160H0z"/><path fill="${color}" fill-rule="evenodd" d="M60 34l-30 14-12 34 18 8 6-12v52h76V78l6 12 18-8-12-34-30-14c-6 10-34 10-40 0z"/></svg>`)}`;

const colours = [
  { value: "sea", label: "Sea", color: "#4f7391" },
  { value: "rust", label: "Rust", color: "#a8553a" },
];
const pictures: Record<string, string> = { sea: shirt("#4f7391"), rust: shirt("#a8553a") };

const linen = {
  name: "Linen shirt",
  options: [
    { name: "Colour", values: colours },
    { name: "Size", values: ["S", "M", "L"].map((value) => ({ value })) },
  ],
  variants: colours.flatMap(({ value: colour }) =>
    ["S", "M", "L"].map((size) => ({
      id: `${colour}-${size}`,
      options: { Colour: colour, Size: size },
      price: size === "L" ? "52.00" : "48.00",
      stock: 14,
    })),
  ),
};

/** Follows the colour, as it reads the same state. */
function Picture() {
  const { value } = useBuyBox();
  return (
    <Image src={pictures[value.Colour ?? "sea"] ?? ""} alt="" shape="square" className="h-48" />
  );
}

function Bar({ target }: { target: RefObject<HTMLDivElement | null> }) {
  const { product, value, names } = useBuyBox();
  return (
    // On a page of yours, leave out from and strategy.
    <StickyBuyBar
      target={target}
      from="always"
      strategy="absolute"
      product={{
        name: product.name,
        detail: names.join(", "),
        image: pictures[value.Colour ?? "sea"],
        price: <BuyBoxPrice size="sm" />,
      }}
      action={<BuyBoxAction buttonOnly />}
    />
  );
}

export default function BuyBoxTwoPlaces() {
  const target = useRef<HTMLDivElement>(null);
  return (
    <BuyBox
      product={linen}
      defaultValue={{ Colour: "sea" }}
      currency="EUR"
      locale="en-IE"
      // Stands for the screen of a phone. Scroll in it.
      className="w-full max-w-xs gap-0 overflow-hidden rounded-2xl border border-border bg-background"
      onAdd={() => new Promise((resolve) => setTimeout(resolve, 900))}
    >
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard */}
      <section aria-label="Product page" tabIndex={0} className="h-104 overflow-y-auto">
        <Picture />
        <div className="flex flex-col gap-5 p-5 pb-28">
          <div className="flex flex-col gap-1">
            <BuyBoxTitle headingLevel={3} className="text-xl" />
            <BuyBoxPrice size="md" />
          </div>
          <BuyBoxOptions />
          <BuyBoxStock />
          <div ref={target}>
            <BuyBoxAction />
          </div>
          <p className="m-0 text-muted-foreground text-sm leading-6">
            Light enough for a summer in town, and heavy enough to keep its shape. The cloth is
            woven in Portugal from flax that needs no watering, and gets softer with every wash.
            Wash it at 40 degrees and hang it up to dry. The buttons are mother of pearl, and a
            spare one is sewn inside the hem.
          </p>
          <p className="m-0 text-muted-foreground text-sm leading-6">
            It is cut straight and true to size. If you are between two sizes, take the smaller one:
            linen gives a little.
          </p>
          <p className="m-0 text-muted-foreground text-sm leading-6">
            We send it in a paper bag, in 2 to 3 days. Send it back within 30 days if it isn't what
            you hoped for, and tell us why, so that the next one is better.
          </p>
        </div>
      </section>
      <Bar target={target} />
    </BuyBox>
  );
}
