import {
  BuyBox,
  BuyBoxAction,
  type BuyBoxActionProps,
  BuyBoxOptions,
  BuyBoxPrice,
  type BuyBoxProps,
  BuyBoxQuantity,
  BuyBoxStock,
  BuyBoxTitle,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type buyBox from "../content/items/buy-box.ts";

const shirt = {
  name: "Linen shirt",
  options: [{ name: "Size", values: [{ value: "S" }, { value: "M" }, { value: "L" }] }],
  variants: [
    { id: "s", options: { Size: "S" }, price: "44.00", stock: 14 },
    { id: "m", options: { Size: "M" }, price: "48.00", stock: 3 },
    { id: "l", options: { Size: "L" }, price: "48.00", stock: 0 },
  ],
};

interface State {
  size?: string;
  status?: BuyBoxActionProps["status"];
  onNotify?: BuyBoxProps["onNotify"];
}

const states: Record<CombinationOf<typeof buyBox>["state"], State> = {
  "to choose": {},
  chosen: { size: "M" },
  adding: { size: "M", status: "pending" },
  added: { size: "M", status: "added" },
  failed: { size: "M", status: "error" },
  "sold out": { size: "L" },
  notice: { size: "L", onNotify: () => {} },
};

export default function BuyBoxVariant({ state }: CombinationOf<typeof buyBox>) {
  const { size, status, onNotify } = states[state];
  return (
    <BuyBox
      product={shirt}
      defaultValue={{ Size: size }}
      onNotify={onNotify}
      currency="EUR"
      locale="en-IE"
      className="w-64 gap-4"
    >
      <div className="flex flex-col gap-1">
        <BuyBoxTitle headingLevel={3} className="text-lg" />
        <BuyBoxPrice size="md" />
      </div>
      <BuyBoxOptions size="sm" />
      <BuyBoxQuantity size="sm">
        <BuyBoxStock size="sm" />
      </BuyBoxQuantity>
      <BuyBoxAction status={status} />
    </BuyBox>
  );
}
