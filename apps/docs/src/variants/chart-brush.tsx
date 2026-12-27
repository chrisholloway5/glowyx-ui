import { AreaChart, ChartBrush } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type chartBrush from "../content/items/chart-brush.ts";

const days = Array.from({ length: 30 }, (_, i) => ({
  day: String(i + 1),
  visits: 60 + ((i * 17) % 23) + i,
}));
const ranges = { all: null, "a stretch": [8, 18] } as const;

export default function ChartBrushVariant({
  preview,
  size,
  state,
}: CombinationOf<typeof chartBrush>) {
  return (
    <AreaChart
      data={days}
      index="day"
      series={[{ key: "visits", label: "Visits" }]}
      defaultRange={ranges[state]}
      size="sm"
      label="Visits by day"
      locale="en-US"
      className="w-72"
    >
      <ChartBrush preview={preview} size={size} />
    </AreaChart>
  );
}
