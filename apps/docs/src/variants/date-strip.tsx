import { type CalendarMark, DateStrip } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/date-strip.ts";

const onDay: Record<string, CalendarMark[]> = {
  "2026-12-22": [{ tone: "info", label: "Meetings", count: 2 }],
  "2026-12-24": [{ tone: "success", label: "Deliveries" }],
  "2026-12-26": [
    { tone: "info", label: "Meetings" },
    { tone: "warning", label: "Deadlines" },
  ],
};

export default function DateStripVariant({
  size,
  aligned,
  marks,
  state,
}: CombinationOf<typeof item>) {
  return (
    <DateStrip
      aria-label={`Day, ${size}, ${aligned}, ${marks}, ${state}`}
      locale="en-GB"
      today="2026-12-24"
      size={size}
      aligned={aligned === "weeks"}
      marks={marks === "dots" ? (date) => onDay[date] : undefined}
      renderDay={marks === "text" ? (date) => `€${40 + Number(date.slice(-1))}` : undefined}
      defaultValue={state === "default" ? null : "2026-12-25"}
      disabled={state === "disabled"}
      className="w-84 max-w-full"
    />
  );
}
