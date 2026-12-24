import { AreaChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type areaChart from "../content/items/area-chart.ts";

const weeks = [
  { week: "W1", north: 32, south: 24, online: 16 },
  { week: "W2", north: 41, south: 20, online: 19 },
  { week: "W3", north: 36, south: 33, online: 24 },
  { week: "W4", north: 47, south: 30, online: 28 },
];

export default function AreaChartVariant({
  layout,
  fill,
  curve,
  labels,
  size,
}: CombinationOf<typeof areaChart>) {
  return (
    <AreaChart
      data={weeks}
      index="week"
      series={[
        { key: "north", label: "North" },
        { key: "south", label: "South" },
        { key: "online", label: "Online" },
      ]}
      layout={layout}
      fill={fill}
      curve={curve}
      labels={labels}
      size={size}
      label="Orders by shop"
      locale="en-US"
      className="w-72"
    />
  );
}
