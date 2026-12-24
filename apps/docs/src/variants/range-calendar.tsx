import { RangeCalendar } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/range-calendar.ts";

const values = {
  empty: null,
  "start-chosen": { start: "2026-12-15", end: null },
  range: { start: "2026-12-15", end: "2026-12-24" },
};

export default function RangeCalendarVariant({
  size,
  months,
  caption,
  state,
}: CombinationOf<typeof item>) {
  return (
    <RangeCalendar
      aria-label={`Range calendar, ${size}, ${months}, ${caption}, ${state}`}
      locale="en-GB"
      today="2026-12-10"
      defaultMonth="2026-12"
      size={size}
      months={months === "two" ? 2 : 1}
      caption={caption}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      value={state === "disabled" || state === "read-only" ? values.range : values[state]}
    />
  );
}
