"use client";

import {
  MoneyProvider,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
  SegmentedControl,
  SegmentedControlItem,
} from "glowyx-ui";
import { useState } from "react";

const costs = {
  post: { label: "By post", value: "4.90", total: "63.90" },
  courier: { label: "By courier, today", value: "9.90", total: "68.90" },
};

export default function OrderSummaryOnAPhone() {
  const [way, setWay] = useState<keyof typeof costs>("post");
  const [isBusy, setBusy] = useState(false);
  const [shown, setShown] = useState(costs.post);
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <div className="flex w-full max-w-sm flex-col gap-4">
        {/* "phone" folds it only on a narrow screen. Here it always does, so that you can see it. */}
        <OrderSummary total={shown.total} collapsible="always" busy={isBusy} announce>
          <OrderSummaryHeader />
          <OrderSummaryRows>
            <OrderSummaryRow label="3 items" value="59.00" />
            <OrderSummaryRow label={shown.label} value={shown.value} />
          </OrderSummaryRows>
          <OrderSummaryTotal />
        </OrderSummary>
        <SegmentedControl
          aria-label="Delivery"
          value={way}
          onValueChange={(next) => {
            const choice = next as keyof typeof costs;
            setWay(choice);
            setBusy(true);
            // Your server works the figures out.
            setTimeout(() => {
              setShown(costs[choice]);
              setBusy(false);
            }, 800);
          }}
        >
          <SegmentedControlItem value="post">Post</SegmentedControlItem>
          <SegmentedControlItem value="courier">Courier</SegmentedControlItem>
        </SegmentedControl>
      </div>
    </MoneyProvider>
  );
}
