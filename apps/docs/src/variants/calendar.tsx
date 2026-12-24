import { Calendar } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/calendar.ts";

export default function CalendarVariant({
  size,
  caption,
  selection,
  state,
  weekNumbers,
}: CombinationOf<typeof item>) {
  const isChosen = state !== "default";
  const shared = {
    "aria-label": `Calendar, ${size}, ${caption}, ${selection}, ${state}, ${weekNumbers}`,
    locale: "en-GB",
    today: "2026-12-10",
    defaultMonth: "2026-12",
    size,
    caption,
    disabled: state === "disabled",
    readOnly: state === "read-only",
    showWeekNumbers: weekNumbers === "on",
  } as const;
  return selection === "multiple" ? (
    <Calendar
      {...shared}
      multiple
      defaultValue={isChosen ? ["2026-12-15", "2026-12-16", "2026-12-24"] : []}
    />
  ) : (
    <Calendar {...shared} defaultValue={isChosen ? "2026-12-24" : null} />
  );
}
