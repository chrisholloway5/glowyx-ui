"use client";

import { ChartBars, ChartFrame, ChartPlot } from "glowyx-ui";

/** Minutes from the order to the door. */
const edges = [10, 20, 30, 40, 50, 60, 70];
const bins = [
  { from: 10, orders: 14 },
  { from: 20, orders: 52 },
  { from: 30, orders: 81 },
  { from: 40, orders: 47 },
  { from: 50, orders: 19 },
  { from: 60, orders: 11 },
];

export default function ChartFrameBins() {
  return (
    <ChartFrame
      data={bins}
      index="from"
      indexScale="number"
      extents={bins.map((_, i) => [edges[i] ?? 0, edges[i + 1] ?? 0])}
      indexTicks={edges}
      rowText={(row) => `${edges[row]} to ${edges[row + 1]} minutes`}
      series={[{ key: "orders", label: "Orders" }]}
      mode="band"
      swatch="bar"
      indexAxis={{ title: "Minutes to the door" }}
      label="Delivery times"
      indexLabel="Time"
      locale="en-US"
      className="w-full max-w-xl"
    >
      <ChartPlot>
        <ChartBars barSize="full" fill="solid" />
      </ChartPlot>
    </ChartFrame>
  );
}
