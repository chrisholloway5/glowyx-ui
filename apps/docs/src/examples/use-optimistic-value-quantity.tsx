"use client";

import { Button, useOptimisticValue } from "glowyx-ui";
import { MinusIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

const inStock = 6;

/** Stands for your server, which takes its time and knows the stock. */
async function saveQuantity(quantity: number) {
  await new Promise((resolve) => setTimeout(resolve, 800));
  return { value: Math.min(quantity, inStock) };
}

export default function UseOptimisticValueQuantity() {
  const [requests, setRequests] = useState(0);
  const quantity = useOptimisticValue({
    value: 1,
    delay: 400,
    onCommit: (next) => {
      setRequests((count) => count + 1);
      return saveQuantity(next);
    },
  });
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p id="quantity-item" className="font-medium">
            Beeswax candles, 24 cm
          </p>
          <p className="text-muted-foreground">Six left in stock</p>
        </div>
        <fieldset
          aria-labelledby="quantity-item"
          aria-busy={quantity.pending}
          className="flex items-center gap-1"
        >
          <Button
            variant="outline"
            size="icon"
            aria-label="One less"
            focusableWhenDisabled
            disabled={quantity.value === 1}
            onClick={() => quantity.set((last) => Math.max(1, last - 1))}
          >
            <MinusIcon aria-hidden />
          </Button>
          <output className="min-w-9 text-center font-medium tabular-nums">{quantity.value}</output>
          <Button
            variant="outline"
            size="icon"
            aria-label="One more"
            onClick={() => quantity.set((last) => last + 1)}
          >
            <PlusIcon aria-hidden />
          </Button>
        </fieldset>
      </div>
      <p className="border-border border-t pt-3 text-muted-foreground tabular-nums">
        {quantity.pending ? "Saving…" : "Saved."} Requests so far: {requests}
      </p>
    </div>
  );
}
