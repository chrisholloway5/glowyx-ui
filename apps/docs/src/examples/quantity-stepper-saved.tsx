"use client";

import { QuantityStepper, useOptimisticValue } from "glowyx-ui";
import { useState } from "react";

/** Stands for your server, which takes its time. */
async function saveQuantity(_quantity: number) {
  await new Promise((resolve) => setTimeout(resolve, 1200));
}

export default function QuantityStepperSaved() {
  const [requests, setRequests] = useState(0);
  const quantity = useOptimisticValue({
    value: 1,
    // Waits until the presses rest, so that five of them are one request.
    delay: 400,
    onCommit: (next) => {
      setRequests((count) => count + 1);
      return saveQuantity(next);
    },
  });
  return (
    <div className="flex flex-col items-start gap-3">
      <QuantityStepper
        itemName="Notebook"
        value={quantity.value}
        onValueChange={quantity.set}
        pending={quantity.pending}
      />
      <p className="text-muted-foreground text-sm tabular-nums">
        {quantity.pending ? "Saving…" : "Saved."} Requests so far: {requests}
      </p>
    </div>
  );
}
