import { addDays, CalendarHeatmap } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type calendarHeatmap from "../content/items/calendar-heatmap.ts";

const lengths = { quarter: 91, "half-year": 182 } as const;

export default function CalendarHeatmapVariant({
  view,
  range,
  steps,
  size,
}: CombinationOf<typeof calendarHeatmap>) {
  const length = lengths[range];
  const days = Array.from({ length }, (_, day) => ({
    date: addDays("2026-12-31", day - length + 1),
    value: (day * 37) % 15,
  }));
  return (
    <CalendarHeatmap
      data={days}
      view={view}
      size={size}
      scale={{ steps }}
      label="Activity"
      locale="en-GB"
      className="w-96 max-w-full"
    />
  );
}
