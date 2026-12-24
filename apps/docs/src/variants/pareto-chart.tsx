import { ParetoChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type paretoChart from "../content/items/pareto-chart.ts";

const faults = [
  { fault: "Scratch", count: 42 },
  { fault: "Dent", count: 27 },
  { fault: "Stain", count: 13 },
  { fault: "Gap", count: 9 },
  { fault: "Bend", count: 5 },
];

export default function ParetoChartVariant({
  threshold,
  labels,
  orientation,
  size,
}: CombinationOf<typeof paretoChart>) {
  return (
    <ParetoChart
      data={faults}
      index="fault"
      valueKey="count"
      valueLabel="Faults"
      threshold={threshold === "with" ? 0.8 : false}
      labels={labels}
      orientation={orientation}
      size={size}
      label="Faults by kind"
      locale="en-US"
      className="w-72"
    />
  );
}
