"use client";

import { ShareBar } from "glowyx-ui";
import { useState } from "react";

const costs = [
  { item: "Venue", amount: 5200, note: "Paid in March" },
  { item: "Food and drinks", amount: 4650, note: "Two offers are still open" },
  { item: "Speakers", amount: 2400, note: "Travel for four people" },
  { item: "Printing", amount: 700, note: "Badges and signs" },
];

export default function ShareBarBudget() {
  const [item, setItem] = useState<string | null>("Food and drinks");
  const cost = costs.find((each) => each.item === item);

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <ShareBar
        data={costs}
        index="item"
        series={{ key: "amount", label: "Amount" }}
        total={12000}
        restLabel="Left"
        overLabel="{value} over the budget"
        value={item}
        onValueChange={setItem}
        patterns
        format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
        label="Budget of the conference"
        locale="en-US"
      />
      <p className="text-muted-foreground text-sm">
        {cost ? `${cost.item}: ${cost.note}` : "Pick a cost to see its note."}
      </p>
    </div>
  );
}
