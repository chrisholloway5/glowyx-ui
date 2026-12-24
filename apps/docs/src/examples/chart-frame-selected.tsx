"use client";

import { ChartFrame, ChartPlot, useChartFrame } from "glowyx-ui";
import { useState } from "react";

const months = [
  { month: "January", orders: 310, best: "Desk lamp" },
  { month: "February", orders: 280, best: "Wool blanket" },
  { month: "March", orders: 360, best: "Garden chair" },
  { month: "April", orders: 420, best: "Garden chair" },
  { month: "May", orders: 470, best: "Parasol" },
];

function Columns() {
  const { visible, values, x, y, band } = useChartFrame();
  return visible.map((row) => (
    <span
      key={row}
      className="absolute bottom-0 rounded-t-sm bg-chart-1 forced-colors:bg-[CanvasText]"
      style={{
        left: `${x(row) - band / 4}%`,
        width: `${band / 2}%`,
        top: `${y(values[0]?.[row] ?? 0)}%`,
      }}
    />
  ));
}

export default function ChartFrameSelected() {
  const [month, setMonth] = useState<string | null>("March");
  const picked = months.find((row) => row.month === month);
  return (
    <div className="flex w-full max-w-xl flex-col gap-4 sm:flex-row sm:items-center">
      <ChartFrame
        data={months}
        index="month"
        series={[{ key: "orders", label: "Orders" }]}
        mode="band"
        swatch="bar"
        value={month}
        onValueChange={setMonth}
        label="Orders by month"
        locale="en-US"
        className="w-full min-w-0 sm:flex-1"
      >
        <ChartPlot>
          <Columns />
        </ChartPlot>
      </ChartFrame>
      <p aria-live="polite" className="w-full text-sm sm:w-40">
        {picked
          ? `${picked.month}: ${picked.orders} orders, most of them for the ${picked.best.toLowerCase()}.`
          : "Pick a month to see what sold best."}
      </p>
    </div>
  );
}
