import { LineChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type lineChart from "../content/items/line-chart.ts";

const days = [
  { day: "Mon", north: 32, south: 24 },
  { day: "Tue", north: 41, south: 18 },
  { day: "Wed", north: null, south: 22 },
  { day: "Thu", north: 47, south: 31 },
  { day: "Fri", north: 52, south: 27 },
];

export default function LineChartVariant({
  curve,
  fill,
  points,
  labels,
  gaps,
}: CombinationOf<typeof lineChart>) {
  return (
    <LineChart
      data={days}
      index="day"
      series={[
        { key: "north", label: "North", area: fill === "area" },
        { key: "south", label: "South" },
      ]}
      label="Orders by shop"
      curve={curve}
      points={points}
      labels={labels}
      gaps={gaps}
      locale="en-US"
      className="h-52 w-[30rem] max-w-full"
    />
  );
}
