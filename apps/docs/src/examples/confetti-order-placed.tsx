"use client";

import { Button, Confetti } from "glowyx-ui";
import { useState } from "react";

export default function ConfettiOrderPlaced() {
  const [orderId, setOrderId] = useState<number>();
  return (
    <div className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-border bg-card p-6 text-card-foreground">
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-medium">Oak side table</span>
        <span className="tabular-nums">£149</span>
      </div>
      <Button onClick={() => setOrderId((last = 1041) => last + 1)}>Place order</Button>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {orderId ? `Order ${orderId} is placed. It leaves on Monday.` : null}
      </p>
      <Confetti fire={orderId} />
    </div>
  );
}
