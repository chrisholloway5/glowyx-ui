import { DifferenceChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/difference-chart.ts";

const months = [
  { month: "Jan", actual: 34, plan: 28 },
  { month: "Feb", actual: 41, plan: 31 },
  { month: "Mar", actual: 27, plan: 35 },
  { month: "Apr", actual: 30, plan: 38 },
  { month: "May", actual: 45, plan: 40 },
];

export default function DifferenceChartVariant({
  second,
  curve,
  goodWhen,
  size,
}: CombinationOf<typeof item>) {
  return (
    <DifferenceChart
      data={months}
      index="month"
      first={{ key: "actual", label: "Actual" }}
      second={second === "line" ? { key: "plan", label: "Plan" } : { value: 35, label: "Limit" }}
      curve={curve}
      goodWhen={goodWhen}
      size={size}
      label="Hours by month"
      locale="en-US"
      className="w-72"
    />
  );
}
