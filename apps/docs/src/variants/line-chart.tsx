import { LineChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type lineChart from "../content/items/line-chart.ts";

const days = [
  { day: "Mon", north: 32, south: 24, east: 18, west: 12, online: 6 },
  { day: "Tue", north: 41, south: 28, east: 16, west: 15, online: 9 },
  { day: "Wed", north: 38, south: 33, east: 21, west: 13, online: 11 },
  { day: "Thu", north: 47, south: 31, east: 25, west: 17, online: 10 },
  { day: "Fri", north: 52, south: 37, east: 24, west: 19, online: 14 },
];

const lines = [
  { key: "north", label: "North" },
  { key: "south", label: "South" },
  { key: "east", label: "East" },
  { key: "west", label: "West" },
  { key: "online", label: "Online" },
] as const;

export default function LineChartVariant({ curve, area, series }: CombinationOf<typeof lineChart>) {
  return (
    <LineChart
      data={days}
      index="day"
      series={lines.slice(0, series).map((line) => ({ ...line, area }))}
      label="Orders by shop"
      curve={curve}
      locale="en-US"
      className="h-48 w-72"
    />
  );
}
