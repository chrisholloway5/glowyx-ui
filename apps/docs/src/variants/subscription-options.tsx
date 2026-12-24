import { SubscriptionOptions, type SubscriptionOptionsProps } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type subscriptionOptions from "../content/items/subscription-options.ts";

const once = { price: 20 };

const states: Record<
  CombinationOf<typeof subscriptionOptions>["state"],
  Omit<SubscriptionOptionsProps, "ref">
> = {
  "nothing chosen": { once },
  once: { once, defaultValue: { type: "once" } },
  regular: { once, defaultValue: { type: "regular", every: "month" } },
  "with a trial": {
    once,
    defaultValue: { type: "regular", every: "month" },
    trial: { price: 9, length: "the first box" },
  },
  "one way only": {},
  disabled: { once, disabled: true },
};

export default function SubscriptionOptionsVariant({
  state,
  ...props
}: CombinationOf<typeof subscriptionOptions>) {
  return (
    <SubscriptionOptions
      {...props}
      {...states[state]}
      className="w-80 max-w-full"
      currency="EUR"
      locale="en-IE"
      regular={{
        price: 17,
        intervals: [
          { value: "month", label: "month" },
          { value: "quarter", label: "three months" },
        ],
        terms: "Pause or stop whenever you like.",
      }}
    />
  );
}
