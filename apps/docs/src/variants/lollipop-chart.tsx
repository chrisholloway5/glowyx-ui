import { LollipopChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/lollipop-chart.ts";

const rows = [
  { place: "North", change: 18 },
  { place: "East", change: 11 },
  { place: "South", change: -6 },
  { place: "West", change: 7 },
];

export default function LollipopChartVariant({
  orientation,
  stem,
  dot,
  colorBy,
}: CombinationOf<typeof item>) {
  return (
    <LollipopChart
      data={rows}
      index="place"
      valueKey="change"
      valueLabel="Change"
      orientation={orientation}
      stem={stem === "with"}
      dot={dot}
      colorBy={colorBy}
      label="Change in orders by region"
      locale="en-US"
      className="w-72"
    />
  );
}
