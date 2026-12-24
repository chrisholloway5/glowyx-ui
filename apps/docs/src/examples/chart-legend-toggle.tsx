"use client";

import { AreaChart, ChartLegend } from "glowyx-ui";
import { useState } from "react";

const shops = [
  { key: "north", label: "North" },
  { key: "south", label: "South" },
  { key: "online", label: "Online" },
] as const;

const orders = [
  { week: "W1", north: 32, south: 24, online: 16 },
  { week: "W2", north: 41, south: 20, online: 19 },
  { week: "W3", north: 36, south: 33, online: 24 },
  { week: "W4", north: 47, south: 30, online: 28 },
];
const visits = [
  { week: "W1", north: 320, south: 260, online: 510 },
  { week: "W2", north: 390, south: 240, online: 560 },
  { week: "W3", north: 370, south: 310, online: 640 },
  { week: "W4", north: 430, south: 300, online: 720 },
];

export default function ChartLegendToggle() {
  const [hidden, setHidden] = useState<readonly string[]>([]);
  const shared = {
    index: "week",
    series: shops,
    legend: false,
    size: "sm",
    hiddenSeries: hidden,
    locale: "en-US",
  } as const;
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <ChartLegend
        series={shops}
        swatch="area"
        mode="toggle"
        hidden={hidden}
        onHiddenChange={setHidden}
        label="Shops"
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <AreaChart {...shared} data={orders} label="Orders" showLabel />
        <AreaChart {...shared} data={visits} label="Visits" showLabel />
      </div>
    </div>
  );
}
