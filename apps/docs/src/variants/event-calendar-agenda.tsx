import { type CalendarEvent, EventCalendarAgenda } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/event-calendar-agenda.ts";

// Far ahead, so that none of them is over when this is looked at.
const events: CalendarEvent[] = [
  { id: "fair", title: "Book fair", start: "2036-12-18", end: "2036-12-19", tone: "success" },
  { id: "plan", title: "Plan the week", start: "2036-12-18T09:00", end: "2036-12-18T10:30" },
  { id: "lunch", title: "Lunch", start: "2036-12-19T12:00", end: "2036-12-19T13:00" },
  { id: "call", title: "Call", start: "2036-12-22T15:00", end: "2036-12-22T15:30", tone: "info" },
];

export default function EventCalendarAgendaVariant({
  group,
  density,
  emptyDays,
  state,
}: CombinationOf<typeof item>) {
  return (
    <EventCalendarAgenda
      events={state === "default" ? events : []}
      loading={state === "loading"}
      from="2036-12-18"
      span={5}
      group={group}
      density={density}
      showEmptyDays={emptyDays === "shown"}
      locale="en-GB"
      timeZone="Europe/London"
      className="w-lg max-w-full overflow-hidden"
    />
  );
}
