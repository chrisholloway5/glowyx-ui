import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarWeek,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/event-calendar-week.ts";

const events: CalendarEvent[] = [
  { id: "fair", title: "Book fair", start: "2026-12-23", end: "2026-12-24", tone: "success" },
  { id: "plan", title: "Plan the week", start: "2026-12-23T09:00", end: "2026-12-23T10:30" },
  { id: "call", title: "Call", start: "2026-12-23T10:00", end: "2026-12-23T10:30", tone: "info" },
  { id: "lunch", title: "Lunch", start: "2026-12-24T11:00", end: "2026-12-24T12:00" },
];
const days = { one: 1, three: 3, work: "work", seven: 7 } as const;

export default function EventCalendarWeekVariant({
  days: count,
  hourHeight,
  zones,
  state,
}: CombinationOf<typeof item>) {
  return (
    <EventCalendar
      aria-label={`Calendar, ${count}, ${hourHeight}, ${zones}, ${state}`}
      events={events}
      loading={state === "loading"}
      date="2026-12-23"
      now="2026-12-23T09:40:00Z"
      views={["week"]}
      locale="en-GB"
      timeZone="Europe/London"
      className={`max-w-full overflow-hidden ${count === "one" ? "w-64" : "w-3xl"}`}
    >
      <EventCalendarContent className="border-t-0">
        <EventCalendarWeek
          days={days[count]}
          hourHeight={hourHeight}
          secondTimeZone={zones === "two" ? "Asia/Tokyo" : undefined}
          startHour={9}
          endHour={12}
        />
      </EventCalendarContent>
    </EventCalendar>
  );
}
