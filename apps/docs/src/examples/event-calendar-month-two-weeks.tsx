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
  { id: "a", title: "Paint the hall", start: "2026-12-14", end: "2026-12-16" },
  { id: "b", title: "Order tiles", start: "2026-12-15T09:00", end: "2026-12-15T09:30" },
  { id: "c", title: "Lay the floor", start: "2026-12-17", end: "2026-12-22", tone: "success" },
  { id: "d", title: "Meet the owners", start: "2026-12-18T15:00", end: "2026-12-18T16:00" },
  { id: "e", title: "Fit the kitchen", start: "2026-12-23", end: "2026-12-24", tone: "warning" },
  { id: "f", title: "Hand over the keys", start: "2026-12-24T12:00", end: "2026-12-24T12:30" },
];

export default function EventCalendarMonthTwoWeeks() {
  return (
    <EventCalendar
      events={events}
      defaultDate="2026-12-16"
      weekStartsOn={1}
      views={[{ value: "fortnight", label: "Two weeks", unit: "week", count: 2 }]}
      className="w-full max-w-4xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <EventCalendarMonth weeks={2} weekends={false} showWeekNumbers />
      </EventCalendarContent>
    </EventCalendar>
  );
}
