import { DensityChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type densityChart from "../content/items/density-chart.ts";

/** Invented minutes: most of them near the middle. */
const minutes = (day: string, middle: number, spread: number) =>
  Array.from({ length: 40 }, (_, i) => {
    const part = (i + 0.5) / 40;
    return { day, minutes: Math.round((middle + spread * Math.log(part / (1 - part))) * 10) / 10 };
  });
const waits = [...minutes("Weekday", 12, 1.6), ...minutes("Weekend", 19, 2.2)];

export default function DensityChartVariant({
  type,
  fill,
  rug,
  size,
}: CombinationOf<typeof densityChart>) {
  return (
    <DensityChart
      data={waits}
      valueKey="minutes"
      groupKey="day"
      type={type}
      fill={fill === "with"}
      rug={rug === "with"}
      size={size}
      min={0}
      label="Minutes in the queue"
      locale="en-US"
      className="w-72"
    />
  );
}
