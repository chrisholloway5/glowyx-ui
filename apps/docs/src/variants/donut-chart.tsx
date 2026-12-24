import { DonutChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/donut-chart.ts";

const sources = [
  { source: "Search", visits: 4200 },
  { source: "Direct", visits: 2600 },
  { source: "Social", visits: 1500 },
  { source: "Email", visits: 1100 },
  { source: "Adverts", visits: 900 },
  { source: "Partners", visits: 500 },
  { source: "Print", visits: 300 },
];

export default function DonutChartVariant({ segments, rest }: CombinationOf<typeof item>) {
  return (
    <DonutChart
      data={sources.slice(0, rest ? segments + 2 : segments)}
      index="source"
      series={{ key: "visits", label: "Visits" }}
      label="Traffic sources"
      maxSegments={segments}
      locale="en-US"
      className="w-64"
    />
  );
}
