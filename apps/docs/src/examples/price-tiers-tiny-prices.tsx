"use client";

import { PriceTiers } from "glowyx-ui";

export default function PriceTiersTinyPrices() {
  return (
    <PriceTiers
      className="max-w-lg"
      variant="chips"
      currency="USD"
      showSaving="none"
      tiers={[
        { upTo: 10_000, unitAmount: "0.006" },
        { upTo: 1_000_000, unitAmount: "0.0045" },
        { upTo: null, unitAmount: "0.00325" },
      ]}
      quantity={250_000}
      unit={(_, written) => `${written} requests`}
      labels={{ name: "Price for each request" }}
    />
  );
}
