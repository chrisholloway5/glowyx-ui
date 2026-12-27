import { AddToCalendar } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type addToCalendar from "../content/items/add-to-calendar.ts";

const event = {
  id: "readings/7",
  title: "An evening of readings",
  start: "2026-12-24T19:00:00Z",
  end: "2026-12-24T21:30:00Z",
};

export default function AddToCalendarVariant({
  anatomy,
  variant,
  size,
  state,
}: CombinationOf<typeof addToCalendar>) {
  return (
    <AddToCalendar
      event={event}
      links={anatomy === "menu" ? ["google", "outlook"] : undefined}
      variant={variant}
      size={size}
      now="2026-12-26T09:30:00Z"
      allowPast={state !== "over"}
      disabled={state === "disabled"}
    />
  );
}
