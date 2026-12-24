import { BarChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/bar-chart.ts";

const days = [
  { day: "Mon", north: 32, south: 24, east: 18, west: 12, online: 6 },
  { day: "Tue", north: 41, south: 28, east: 16, west: 15, online: 9 },
  { day: "Wed", north: 38, south: 33, east: 21, west: 13, online: 11 },
];

const bars = [
  { key: "north", label: "North" },
  { key: "south", label: "South" },
  { key: "east", label: "East" },
  { key: "west", label: "West" },
  { key: "online", label: "Online" },
] as const;

export default function BarChartVariant({
  orientation,
  series,
  labels,
  barSize,
  state,
}: CombinationOf<typeof item>) {
  return (
    <BarChart
      data={days}
      index="day"
      series={bars.slice(0, series)}
      label="Orders by shop"
      orientation={orientation}
      labels={labels}
      barSize={barSize}
      highlight={state === "highlighted" ? "Tue" : null}
      {...(state === "selected" ? { defaultValue: "Tue" } : {})}
      locale="en-US"
      className="w-72"
    />
  );
}
