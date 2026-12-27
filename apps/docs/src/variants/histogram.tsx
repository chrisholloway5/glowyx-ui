import { Histogram } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type histogram from "../content/items/histogram.ts";

/** Invented minutes: most of them near the middle. */
const minutes = (day: string, count: number, middle: number, spread: number) =>
  Array.from({ length: count }, (_, i) => {
    const part = (i + 0.5) / count;
    return { day, minutes: Math.round((middle + spread * Math.log(part / (1 - part))) * 10) / 10 };
  });
const waits = [...minutes("Weekday", 60, 12, 1.6), ...minutes("Weekend", 30, 18, 2.2)];

export default function HistogramVariant({
  measure,
  layout,
  curve,
  size,
}: CombinationOf<typeof histogram>) {
  return (
    <Histogram
      data={waits}
      valueKey="minutes"
      groupKey="day"
      measure={measure}
      layout={layout}
      curve={curve === "with"}
      size={size}
      min={0}
      label="Minutes in the queue"
      locale="en-US"
      className="w-72"
    />
  );
}
