"use client";

import { PaymentCard } from "glowyx-ui";
import { useState } from "react";

export default function PaymentCardTurns() {
  const [side, setSide] = useState<"front" | "back">("front");
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <PaymentCard
        variant="gradient"
        label="Credit card"
        issuer="Harbour Credit"
        last4="0817"
        name="Jonas Berg"
        expires={{ month: 11, year: 2030 }}
        side={side}
        onSideChange={setSide}
        backText="Lost it? Freeze it in the app first, then write to us."
      />
      <p className="text-muted-foreground text-sm">Press the card to turn it.</p>
    </div>
  );
}
