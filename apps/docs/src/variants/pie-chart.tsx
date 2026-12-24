import { PieChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type pieChart from "../content/items/pie-chart.ts";

const sources = [
  { source: "Search", orders: 38 },
  { source: "Direct", orders: 27 },
  { source: "Email", orders: 21 },
  { source: "Social", orders: 14 },
];

export default function PieChartVariant({
  shape,
  labels,
  patterns,
  size,
  state,
}: CombinationOf<typeof pieChart>) {
  return (
    <PieChart
      data={sources}
      index="source"
      series={{ key: "orders", label: "Orders" }}
      shape={shape}
      labels={labels}
      patterns={patterns}
      size={size}
      value={state === "selected" ? "Direct" : undefined}
      label="Orders by source"
      locale="en-US"
      className="w-144 max-w-full"
    />
  );
}
