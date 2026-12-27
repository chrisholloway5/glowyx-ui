"use client";

import { CartFillIcon, QuantityStepper } from "glowyx-ui";
import { useState } from "react";

export default function CartFillIconQuantity() {
  const [count, setCount] = useState(2);
  return (
    <div className="flex w-full max-w-sm flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground text-sm">
      <div className="grid gap-1">
        <span className="font-medium">Beeswax candle</span>
        <span className="flex items-center gap-2 text-muted-foreground">
          <CartFillIcon count={count} />
          {count === 0 ? "None" : count} in your cart
        </span>
      </div>
      <QuantityStepper
        itemName="Beeswax candle"
        min={0}
        max={12}
        value={count}
        onValueChange={setCount}
      />
    </div>
  );
}
