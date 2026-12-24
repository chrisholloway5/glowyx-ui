"use client";

import { PriceTiers, QuantityStepper } from "glowyx-ui";
import { useState } from "react";

export default function PriceTiersGraduated() {
  const [seats, setSeats] = useState(14);
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <QuantityStepper itemName="Seats" value={seats} onValueChange={setSeats} />
      <PriceTiers
        mode="graduated"
        currency="EUR"
        tiers={[
          { upTo: 5, unitAmount: 15 },
          { upTo: 20, unitAmount: 12 },
          { upTo: null, unitAmount: 8 },
        ]}
        quantity={seats}
        onQuantityChange={setSeats}
        unit={(count, written) => `${written} ${count === 1 ? "seat" : "seats"}`}
        labels={{ quantity: "Seats", price: "Each per month" }}
      />
    </div>
  );
}
