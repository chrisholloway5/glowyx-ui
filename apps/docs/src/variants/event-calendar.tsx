import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarEvent,
  EventCalendarHeader,
  EventCalendarLegend,
  EventCalendarNav,
  EventCalendarTitle,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/event-calendar.ts";

const lunch: CalendarEvent = {
  ...{ id: "lunch", title: "Team lunch", calendarId: "work" },
  start: "2026-12-24T12:00",
  end: "2026-12-24T13:00",
};
const trip: CalendarEvent = {
  ...{ id: "trip", title: "Class trip", calendarId: "work" },
  start: "2026-12-24",
  end: "2026-12-26",
};
const call: CalendarEvent = {
  ...{ id: "call", title: "Call the printer", calendarId: "work" },
  start: "2026-12-24T15:30",
  end: "2026-12-24T16:00",
};

export default function EventCalendarVariant({
  size,
  eventVariant,
  tone,
  state,
}: CombinationOf<typeof item>) {
  return (
    <EventCalendar
      aria-label={`Calendar, ${size}, ${eventVariant}, ${tone}, ${state}`}
      events={[lunch, trip, call]}
      calendars={[{ id: "work", label: "Work", tone }]}
      size={size}
      eventVariant={eventVariant}
      loading={state === "loading"}
      date="2026-12-24"
      now="2026-12-24T09:00:00Z"
      views={["day"]}
      locale="en-GB"
      timeZone="Europe/London"
      headingLevel={3}
      onEventPress={() => {}}
      className="w-72"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
        <EventCalendarLegend />
      </EventCalendarHeader>
      <EventCalendarContent className="grid gap-1.5 p-2">
        <EventCalendarEvent event={trip} layout="line" endsAfter />
        <EventCalendarEvent event={lunch} />
        <EventCalendarEvent event={call} layout="dot" />
      </EventCalendarContent>
    </EventCalendar>
  );
}
