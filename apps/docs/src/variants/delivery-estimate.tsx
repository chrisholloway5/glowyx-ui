import { DeliveryEstimate, type DeliveryEstimateProps, MoneyProvider } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type deliveryEstimate from "../content/items/delivery-estimate.ts";

type Variant = CombinationOf<typeof deliveryEstimate>;

const states: Record<Variant["state"], DeliveryEstimateProps> = {
  ready: { arrives: "2027-01-07", price: 0 },
  "with time left": { arrives: "2027-01-05", orderBy: "2027-01-04T14:00:00Z", price: "4.90" },
  loading: { status: "loading" },
  "unknown place": {
    status: "unknown",
    arrives: ["2027-01-06", "2027-01-08"],
    place: undefined,
  },
  "not delivered": { status: "not-delivered" },
  failed: { status: "error", onRetry: () => {} },
};

export default function DeliveryEstimateVariant({ variant, size, state }: Variant) {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <DeliveryEstimate
        variant={variant}
        size={size}
        className="w-80 max-w-full"
        place="Dublin 8"
        onPlaceChange={() => {}}
        now="2027-01-04T10:47:30Z"
        timeZone="Europe/Dublin"
        locale="en-IE"
        {...states[state]}
      />
    </MoneyProvider>
  );
}
