import {
  OrderCard,
  OrderCardActions,
  OrderCardHeader,
  OrderCardItems,
  SampleGood,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type orderCard from "../content/items/order-card.ts";

const labels = {
  default: "Being packed",
  info: "Arrives Tuesday",
  success: "Delivered 3 May",
  warning: "Needs your address",
  error: "Payment failed",
};

export default function OrderCardVariant({
  variant,
  size,
  look,
  tone,
}: CombinationOf<typeof orderCard>) {
  return (
    <div className={variant === "row" ? "w-160 max-w-full" : "w-72 max-w-full"}>
      <OrderCard
        variant={variant}
        size={size}
        number="10482"
        status={{ label: labels[tone], tone }}
        placedAt="2026-05-01"
        total="96.50"
        currency="EUR"
        locale="en-IE"
        href="#order"
      >
        <OrderCardHeader />
        <OrderCardItems
          look={look}
          items={[
            { name: "Linen shirt", image: <SampleGood good="shirt" /> },
            { name: "Bowl", image: <SampleGood good="bowl" /> },
          ]}
        />
        <OrderCardActions fold={0} actions={[{ label: "Buy again" }]} />
      </OrderCard>
    </div>
  );
}
