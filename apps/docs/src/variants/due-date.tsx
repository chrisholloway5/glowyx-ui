import { addDays, DueDate, useToday } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/due-date.ts";

const now = "2036-06-16T09:00:00Z";
const days = { upcoming: 5, soon: 1, today: 0, overdue: -3, done: 0 };

export default function DueDateVariant({
  variant,
  format,
  size,
  state,
}: CombinationOf<typeof item>) {
  const settings = { now, timeZone: "Europe/London" };
  const today = useToday(settings) ?? "2036-06-16";
  return (
    <DueDate
      {...settings}
      {...{ variant, format, size }}
      locale="en-GB"
      value={addDays(today, days[state])}
      completedAt={state === "done" ? addDays(today, -1) : null}
    />
  );
}
