"use client";

import { MoneyProvider, PriceTiers, QuantityStepper } from "glowyx-ui";
import { useState } from "react";

const tiers = [
  { upTo: 11, unitAmount: 6.5 },
  { upTo: 47, unitAmount: 5.9, label: "A full tray" },
  { upTo: 143, unitAmount: 5.2, label: "A full crate" },
  { upTo: null, unitAmount: null },
];

export default function PriceTiersWithAStepper() {
  const [quantity, setQuantity] = useState(10);
  return (
    <MoneyProvider currency="EUR">
      <div className="flex w-full max-w-2xl flex-col gap-4">
        <QuantityStepper itemName="Glazed mug" value={quantity} onValueChange={setQuantity} />
        <PriceTiers
          variant="cards"
          tiers={tiers}
          quantity={quantity}
          onQuantityChange={setQuantity}
          unit={(count, written) => `${written} ${count === 1 ? "mug" : "mugs"}`}
        />
      </div>
    </MoneyProvider>
  );
}
