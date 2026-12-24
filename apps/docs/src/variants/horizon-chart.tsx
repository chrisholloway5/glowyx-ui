import { HorizonChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/horizon-chart.ts";

const series = [
  { key: "coast", label: "Coast" },
  { key: "hills", label: "Hills" },
  { key: "city", label: "City" },
] as const;
const days = Array.from({ length: 28 }, (_, day) => ({
  day: String(day + 1),
  coast: Number((3.5 * Math.sin(day / 4)).toFixed(1)),
  hills: Number((9 * Math.sin(day / 5 + 2) + 2 * Math.sin(day)).toFixed(1)),
  city: Number((6 * Math.cos(day / 3) + 1.5 * Math.sin(day * 1.4)).toFixed(1)),
}));

export default function HorizonChartVariant({
  bands,
  rowHeight,
  negative,
  scale,
}: CombinationOf<typeof item>) {
  return (
    <HorizonChart
      data={days}
      index="day"
      series={series}
      bands={bands}
      rowHeight={rowHeight}
      negative={negative}
      scale={scale}
      helpText=""
      label="Temperature against the mean of the month"
      locale="en-US"
      className="w-72"
    />
  );
}
