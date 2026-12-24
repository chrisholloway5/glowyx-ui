import { AreaChart, ChartZoom } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type chartZoom from "../content/items/chart-zoom.ts";

const days = Array.from({ length: 40 }, (_, i) => ({
  day: String(i + 1),
  visits: 60 + ((i * 17) % 23) + i,
}));
const ranges = { "full view": null, zoomed: [10, 24], "at the end": [25, 39] } as const;

export default function ChartZoomVariant({ toolbar, state }: CombinationOf<typeof chartZoom>) {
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
      <ChartZoom toolbar={toolbar} />
    </AreaChart>
  );
}
