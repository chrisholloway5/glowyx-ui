"use client";

import { ChoiceChip, ChoiceChips } from "glowyx-ui";
import { useState } from "react";

const orders = [
  { id: "1043", state: "open", text: "Two desk lamps" },
  { id: "1042", state: "sent", text: "Walnut shelf" },
  { id: "1040", state: "open", text: "Linen curtains" },
  { id: "1037", state: "sent", text: "Set of six bowls" },
  { id: "1031", state: "sent", text: "Wool rug" },
];
const states = [
  { value: "open", label: "Open" },
  { value: "sent", label: "Sent" },
  { value: "returned", label: "Returned" },
];

export default function ChoiceChipsCounts() {
  const [state, setState] = useState<string | null>("open");
  const shown = orders.filter((order) => state === null || order.state === state);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <ChoiceChips
        aria-label="Show orders"
        size="sm"
        clearable
        value={state}
        onValueChange={setState}
      >
        {states.map(({ value, label }) => (
          <ChoiceChip
            key={value}
            value={value}
            count={orders.filter((order) => order.state === value).length}
          >
            {label}
          </ChoiceChip>
        ))}
      </ChoiceChips>
      <ul className="flex flex-col gap-2 text-sm">
        {shown.map(({ id, text }) => (
          <li key={id} className="flex justify-between gap-4 border-border border-b pb-2">
            {text} <span className="text-muted-foreground tabular-nums">{id}</span>
          </li>
        ))}
        {shown.length === 0 && <li className="text-muted-foreground">No orders here.</li>}
      </ul>
    </div>
  );
}
