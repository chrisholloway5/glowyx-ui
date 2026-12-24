import { AddToCartButton, ImagePlaceholder, Price, StickyBuyBar } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type stickyBuyBar from "../content/items/sticky-buy-bar.ts";

const availability = {
  open: "available",
  "sold out": "sold-out",
  "with a choice missing": "choose",
} as const;

export default function StickyBuyBarVariant({
  side,
  inset,
  state,
}: CombinationOf<typeof stickyBuyBar>) {
  return (
    <div className="relative h-40 w-96 max-w-full overflow-hidden rounded-xl border border-border">
      <StickyBuyBar
        defaultOpen
        from="always"
        strategy="absolute"
        side={side}
        inset={inset === "floating"}
        product={{
          name: "Linen shirt",
          detail: state === "with a choice missing" ? "No size" : "Blue, M",
          image: <ImagePlaceholder kind="product" size="sm" />,
          price: <Price value="48.00" currency="EUR" locale="en-IE" />,
        }}
        action={
          <AddToCartButton
            availability={availability[state]}
            onUnavailablePress={state === "with a choice missing" ? () => {} : undefined}
          />
        }
      />
    </div>
  );
}
