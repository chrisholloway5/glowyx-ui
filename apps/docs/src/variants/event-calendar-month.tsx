import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarMonth,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/event-calendar-month.ts";

const events: CalendarEvent[] = [
  { id: "fair", title: "Book fair", start: "2026-12-16", end: "2026-12-22", tone: "success" },
  { id: "plan", title: "Plan", start: "2026-12-16T09:00", end: "2026-12-16T10:30" },
  { id: "lunch", title: "Lunch", start: "2026-12-18T12:00", end: "2026-12-18T13:00" },
  { id: "call", title: "Call", start: "2026-12-18T15:00", end: "2026-12-18T15:30", tone: "info" },
  { id: "talk", title: "Talk", start: "2026-12-18T17:00", end: "2026-12-18T18:00" },
];
const rows = { auto: "auto", six: 6, two: 2 } as const;

export default function EventCalendarMonthVariant({
  weeks,
  weekends,
  density,
  state,
}: CombinationOf<typeof item>) {
  return (
    <EventCalendar
      aria-label={`Calendar, ${weeks}, ${weekends}, ${density}, ${state}`}
      events={state === "empty" ? [] : events}
      loading={state === "loading"}
      date="2026-12-18"
      now="2026-12-17T09:40:00Z"
      views={["month"]}
      locale="en-GB"
      timeZone="Europe/London"
      className={`max-w-full overflow-hidden ${density === "compact" ? "w-72" : "w-3xl"}`}
    >
      <EventCalendarContent className="border-t-0">
        <EventCalendarMonth
          weeks={rows[weeks]}
          weekends={weekends === "shown"}
          density={density}
          maxLanes={3}
        />
      </EventCalendarContent>
    </EventCalendar>
  );
}
