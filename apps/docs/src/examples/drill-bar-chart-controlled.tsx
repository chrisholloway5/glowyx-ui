"use client";

import { DrillBarChart } from "glowyx-ui";
import { useState } from "react";

const budget = {
  name: "City budget",
  children: [
    {
      id: "transport",
      name: "Transport",
      children: [
        { name: "Buses", value: 14.2 },
        { name: "Roads", value: 11.8 },
        { name: "Cycle paths", value: 3.1 },
      ],
    },
    {
      id: "schools",
      name: "Schools",
      children: [
        { name: "Teachers", value: 26.4 },
        { name: "Buildings", value: 9.7 },
        { name: "Meals", value: 4.3 },
      ],
    },
    {
      id: "parks",
      name: "Parks",
      children: [
        { name: "Gardeners", value: 4.6 },
        { name: "Playgrounds", value: 1.9 },
      ],
    },
  ],
};

export default function DrillBarChartControlled() {
  // Keep it in the address instead, and a link leads to the open branch.
  const [open, setOpen] = useState<string | null>("schools");
  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <DrillBarChart
        data={budget}
        rootId={open}
        onRootIdChange={setOpen}
        format={{ style: "currency", currency: "EUR", minimumFractionDigits: 1 }}
        label="City budget in millions"
        size="sm"
      />
      <code className="wrap-anywhere rounded-md bg-muted px-3 py-2 text-xs">
        {open ? `/budget?open=${open}` : "/budget"}
      </code>
    </div>
  );
}
