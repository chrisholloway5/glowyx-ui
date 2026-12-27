"use client";

import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarMonth,
  EventCalendarNav,
  EventCalendarTitle,
} from "glowyx-ui";

const events: CalendarEvent[] = [
  { id: "a", title: "Football", start: "2026-12-05T10:00", end: "2026-12-05T11:30" },
  { id: "b", title: "Piano", start: "2026-12-16T15:00", end: "2026-12-16T15:45", tone: "success" },
  { id: "c", title: "Grandpa's birthday", start: "2026-12-16", end: "2026-12-16", tone: "warning" },
  { id: "d", title: "Parents' evening", start: "2026-12-16T18:30", end: "2026-12-16T20:00" },
  { id: "e", title: "Bake sale", start: "2026-12-18T14:00", end: "2026-12-18T16:00" },
  { id: "f", title: "School holidays", start: "2026-12-21", end: "2027-01-03", tone: "info" },
  { id: "g", title: "Skating", start: "2026-12-22T11:00", end: "2026-12-22T12:30" },
];

export default function EventCalendarMonthPhone() {
  return (
    <EventCalendar
      events={events}
      defaultDate="2026-12-16"
      views={["month"]}
      onEventPress={() => {}}
      className="w-96 max-w-full"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <EventCalendarMonth />
      </EventCalendarContent>
    </EventCalendar>
  );
}
