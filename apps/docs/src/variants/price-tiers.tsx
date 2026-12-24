import { PriceTiers, type PriceTiersProps } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type priceTiers from "../content/items/price-tiers.ts";

const states: Record<
  CombinationOf<typeof priceTiers>["state"],
  Pick<PriceTiersProps, "quantity" | "min" | "onQuantityChange">
> = {
  "read only": { quantity: 12 },
  "can be pressed": { quantity: 12, onQuantityChange: () => {} },
  "below the first step": { quantity: 2, min: 5 },
};

export default function PriceTiersVariant({ state, ...props }: CombinationOf<typeof priceTiers>) {
  return (
    <PriceTiers
      {...props}
      {...states[state]}
      className="w-80 max-w-full"
      currency="EUR"
      locale="en-IE"
      tiers={[
        { upTo: 9, unitAmount: 12 },
        { upTo: 49, unitAmount: 10.5 },
        { upTo: null, unitAmount: 9 },
      ]}
    />
  );
}
