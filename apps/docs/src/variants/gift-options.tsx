import { GiftOptions, type GiftOptionsValue } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type giftOptions from "../content/items/gift-options.ts";

const value: GiftOptionsValue = { gift: true, wrap: "cloth", message: "Get well soon" };

export default function GiftOptionsVariant({
  about,
  state,
  ...props
}: CombinationOf<typeof giftOptions>) {
  return (
    <div className="w-72">
      <GiftOptions
        {...props}
        itemName={about === "item" ? "The mug" : undefined}
        value={state === "off" ? { gift: false } : value}
        readOnly={state === "read only"}
        maxLength={state === "message too long" ? 8 : 200}
        wraps={[{ id: "cloth", label: "Linen cloth", price: 6.5 }]}
        currency="EUR"
        locale="en-IE"
      />
    </div>
  );
}
