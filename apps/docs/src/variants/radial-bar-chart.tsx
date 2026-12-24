import { RadialBarChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type radialBarChart from "../content/items/radial-bar-chart.ts";

const sources = [
  { from: "Search", orders: 420 },
  { from: "Direct", orders: 310 },
  { from: "Email", orders: 190 },
];

export default function RadialBarChartVariant({
  sweep,
  thickness,
  labels,
  size,
  state,
}: CombinationOf<typeof radialBarChart>) {
  return (
    <RadialBarChart
      data={state === "empty" ? [] : sources}
      index="from"
      series={{ key: "orders", label: "Orders" }}
      sweep={sweep === "180" ? 180 : sweep === "360" ? 360 : 270}
      thickness={thickness}
      labels={labels}
      size={size}
      value={state === "selected" ? "Direct" : undefined}
      label="Orders by source"
      locale="en-US"
      className="w-96 max-w-full"
    />
  );
}
