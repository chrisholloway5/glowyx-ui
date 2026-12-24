import { RangeBarChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type rangeBarChart from "../content/items/range-bar-chart.ts";

const roles = [
  { role: "Support", from: 34, to: 46, median: 39 },
  { role: "Design", from: 48, to: 71, median: 58 },
  { role: "Data", from: 45, to: 66, median: 52 },
];

export default function RangeBarChartVariant({
  orientation,
  shape,
  labels,
  size,
}: CombinationOf<typeof rangeBarChart>) {
  return (
    <RangeBarChart
      data={roles}
      index="role"
      lowKey="from"
      highKey="to"
      marker={{ key: "median", label: "Median" }}
      label="Pay by role, in thousands"
      orientation={orientation}
      shape={shape}
      labels={labels}
      size={size}
      locale="en-US"
      className="w-72"
    />
  );
}
