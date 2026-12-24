"use client";

import { FreeShippingMeter, QuantityStepper } from "glowyx-ui";
import { useState } from "react";

const goals = [{ at: 3, label: "3 for 2" }];

export default function FreeShippingMeterByNumber() {
  const [quantity, setQuantity] = useState(1);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-medium text-sm">Linen tea towel</span>
        <QuantityStepper
          size="sm"
          itemName="Linen tea towel"
          value={quantity}
          onValueChange={setQuantity}
        />
      </div>
      <FreeShippingMeter variant="text" size="sm" unit="items" value={quantity} goals={goals} />
    </div>
  );
}
