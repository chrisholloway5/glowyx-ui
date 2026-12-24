"use client";

import { DonutChart } from "glowyx-ui";
import { useState } from "react";

const orders = [
  { id: "1042", customer: "Ada Brandt", source: "Search", total: 84 },
  { id: "1041", customer: "Jonas Weil", source: "Newsletter", total: 126 },
  { id: "1040", customer: "Mina Sato", source: "Search", total: 39 },
  { id: "1039", customer: "Leo Marsh", source: "Friends", total: 58 },
  { id: "1038", customer: "Ines Costa", source: "Search", total: 210 },
];

const sources = ["Search", "Newsletter", "Friends"].map((source) => ({
  source,
  orders: orders.filter((order) => order.source === source).length,
}));

export default function DonutChartSelectable() {
  const [source, setSource] = useState<string | null>("Search");
  const shown = orders.filter((order) => source === null || order.source === source);
  return (
    <div className="flex w-full max-w-lg flex-col gap-5">
      <DonutChart
        data={sources}
        index="source"
        series={{ key: "orders", label: "Orders" }}
        label="Orders by source"
        totalLabel="Orders"
        value={source}
        onValueChange={setSource}
        locale="en-US"
        className="w-full max-w-sm"
      />
      <ul aria-label="Orders" className="divide-y divide-border border-border border-y text-sm">
        {shown.map((order) => (
          <li key={order.id} className="flex justify-between gap-4 py-2">
            <span>
              {order.customer} <span className="text-muted-foreground">#{order.id}</span>
            </span>
            <span className="tabular-nums">${order.total}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
