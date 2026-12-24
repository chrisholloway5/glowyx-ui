import { DonutChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/donut-chart.ts";

const sources = [
  { source: "Search", visits: 4200 },
  { source: "Direct", visits: 2600 },
  { source: "Social", visits: 1500 },
  { source: "Email", visits: 700 },
];

export default function DonutChartVariant({
  shape,
  thickness,
  size,
  corner,
  state,
}: CombinationOf<typeof item>) {
  return (
    <DonutChart
      data={state === "empty" ? [] : sources}
      index="source"
      series={{ key: "visits", label: "Visits" }}
      label="Traffic sources"
      shape={shape}
      thickness={thickness}
      size={size}
      corner={corner}
      defaultValue={state === "selected" ? "Direct" : undefined}
      locale="en-US"
      className="w-64"
    />
  );
}
