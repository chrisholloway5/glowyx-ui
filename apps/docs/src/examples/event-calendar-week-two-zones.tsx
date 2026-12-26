"use client";

import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarNav,
  EventCalendarTitle,
  EventCalendarWeek,
} from "glowyx-ui";

// Moments with their zone stand where the calendar's zone has them.
const events: CalendarEvent[] = [
  {
    id: "hello",
    title: "Call with Tokyo",
    start: "2026-12-15T09:00:00Z",
    end: "2026-12-15T10:00:00Z",
  },
  {
    id: "review",
    title: "Review of the drawings",
    start: "2026-12-16T08:00:00Z",
    end: "2026-12-16T09:30:00Z",
  },
  {
    id: "handover",
    title: "Handover",
    start: "2026-12-18T09:00:00Z",
    end: "2026-12-18T09:30:00Z",
  },
];

export default function EventCalendarWeekTwoZones() {
  return (
    <EventCalendar
      events={events}
      defaultDate="2026-12-16"
      timeZone="Europe/London"
      views={["week"]}
      className="w-full max-w-4xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <EventCalendarWeek
          days="work"
          startHour={7}
          endHour={19}
          hourHeight="compact"
          secondTimeZone="Asia/Tokyo"
        />
      </EventCalendarContent>
    </EventCalendar>
  );
}
