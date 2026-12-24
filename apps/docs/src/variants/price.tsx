import { MoneyProvider, Price, PriceGroup, PriceNote, type PriceProps } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type price from "../content/items/price.ts";

const states: Record<
  CombinationOf<typeof price>["state"],
  Pick<PriceProps, "value"> & Partial<PriceProps>
> = {
  regular: { value: 39 },
  reduced: { value: 39, was: 52 },
  range: { value: 39, to: 58 },
  from: { value: 39, from: true },
  "per month": { value: 39, period: "month" },
  free: { value: 0 },
};

export default function PriceVariant({ layout, state, ...props }: CombinationOf<typeof price>) {
  return (
    <MoneyProvider currency="EUR" locale="en-IE" tax="included">
      <PriceGroup layout={layout}>
        <Price {...props} {...states[state]} />
        <PriceNote />
      </PriceGroup>
    </MoneyProvider>
  );
}
