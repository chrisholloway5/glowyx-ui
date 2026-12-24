import { DumbbellChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/dumbbell-chart.ts";

const rows = [
  { place: "North", spring: 24, autumn: 51 },
  { place: "East", spring: 38, autumn: 40 },
  { place: "South", spring: 45, autumn: 29 },
];

export default function DumbbellChartVariant({
  orientation,
  direction,
  labels,
  size,
}: CombinationOf<typeof item>) {
  return (
    <DumbbellChart
      data={rows}
      index="place"
      series={[
        { key: "spring", label: "Spring" },
        { key: "autumn", label: "Autumn" },
      ]}
      orientation={orientation}
      direction={direction === "with"}
      labels={labels}
      size={size}
      label="Orders by region"
      locale="en-US"
      className="w-72"
    />
  );
}
