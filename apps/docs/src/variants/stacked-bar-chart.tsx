import { StackedBarChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type stackedBarChart from "../content/items/stacked-bar-chart.ts";

const weeks = [
  { week: "W1", no: 24, some: 32, yes: 44 },
  { week: "W2", no: 20, some: 26, yes: 61 },
  { week: "W3", no: 33, some: 24, yes: 36 },
];

export default function StackedBarChartVariant({
  layout,
  orientation,
  labels,
  size,
}: CombinationOf<typeof stackedBarChart>) {
  return (
    <StackedBarChart
      data={weeks}
      index="week"
      series={[
        { key: "no", label: "No" },
        { key: "some", label: "Partly" },
        { key: "yes", label: "Yes" },
      ]}
      layout={layout}
      neutral="some"
      orientation={orientation}
      labels={labels}
      size={size}
      label="Answers by week"
      locale="en-US"
      className="w-72"
    />
  );
}
