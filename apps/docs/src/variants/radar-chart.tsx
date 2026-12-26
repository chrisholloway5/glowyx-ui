import { RadarChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type radarChart from "../content/items/radar-chart.ts";

const scores = [
  { quality: "Speed", first: 72, second: 58 },
  { quality: "Comfort", first: 48, second: 81 },
  { quality: "Range", first: 86, second: 64 },
  { quality: "Safety", first: 63, second: 90 },
  { quality: "Price", first: 78, second: 45 },
];

export default function RadarChartVariant({
  grid,
  curve,
  fill,
  size,
  state,
}: CombinationOf<typeof radarChart>) {
  return (
    <RadarChart
      data={state === "empty" ? [] : scores}
      index="quality"
      series={[
        { key: "first", label: "First", area: fill === "area" },
        { key: "second", label: "Second", area: fill === "area" },
      ]}
      max={100}
      grid={grid}
      curve={curve}
      size={size}
      label="Two models compared"
      locale="en-US"
      className="w-128 max-w-full"
    />
  );
}
