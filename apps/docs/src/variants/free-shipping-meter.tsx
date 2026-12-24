import { FreeShippingMeter } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type freeShippingMeter from "../content/items/free-shipping-meter.ts";

const values = { "empty cart": 0, "on the way": 58, reached: 90 };
const goals = [
  { at: 50, label: "free delivery" },
  { at: 80, label: "a free gift" },
];

export default function FreeShippingMeterVariant({
  state,
  ...props
}: CombinationOf<typeof freeShippingMeter>) {
  return (
    <div className="w-64">
      <FreeShippingMeter
        {...props}
        value={values[state]}
        goals={goals}
        currency="EUR"
        locale="en-IE"
      />
    </div>
  );
}
