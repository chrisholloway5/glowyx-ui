import { AreaChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type chartAxis from "../content/items/chart-axis.ts";

const months = [
  { month: "January", rain: 78 },
  { month: "February", rain: 61 },
  { month: "March", rain: 55 },
  { month: "April", rain: 42 },
  { month: "May", rain: 49 },
];

export default function ChartAxisVariant({
  placement,
  side,
  labels,
  lines,
}: CombinationOf<typeof chartAxis>) {
  return (
    <AreaChart
      data={months}
      index="month"
      series={[{ key: "rain", label: "Rain" }]}
      valueAxis={{ placement, side }}
      indexAxis={{ labels }}
      grid={{ lines }}
      size="sm"
      label="Rain by month"
      locale="en-US"
      className="w-72"
    />
  );
}
