"use client";

import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarLegend,
  EventCalendarMonth,
  EventCalendarNav,
  type EventCalendarSource,
  EventCalendarTitle,
} from "glowyx-ui";

const calendars: EventCalendarSource[] = [
  { id: "team", label: "Team" },
  { id: "away", label: "Away", tone: "chart-3" },
  { id: "launch", label: "Launch", tone: "chart-4" },
];
const on = (id: string, calendarId: string, title: string, start: string, end: string) => ({
  ...{ id, calendarId, title, start, end },
});
const events: CalendarEvent[] = [
  on("plan", "team", "Plan the month", "2026-12-01T09:30", "2026-12-01T11:00"),
  on("freeze", "launch", "Code freeze", "2026-12-10", "2026-12-15"),
  on("talks-1", "team", "Talks with the board", "2026-12-08T14:00", "2026-12-08T15:00"),
  on("noor", "away", "Noor on leave", "2026-12-04", "2026-12-08"),
  on("press", "launch", "Press call", "2026-12-16T09:00", "2026-12-16T09:30"),
  on("launch", "launch", "Launch", "2026-12-16T10:00", "2026-12-16T11:00"),
  on("watch", "launch", "Watch the numbers", "2026-12-16T11:00", "2026-12-16T17:00"),
  on("answers", "launch", "Answer the first emails", "2026-12-16T13:00", "2026-12-16T15:00"),
  on("cake", "team", "Cake", "2026-12-16T16:00", "2026-12-16T16:30"),
  on("review", "team", "Look back at the launch", "2026-12-18T10:00", "2026-12-18T11:30"),
  on("dinner", "team", "Team dinner", "2026-12-18T19:00", "2026-12-18T23:00"),
  on("closed", "away", "Office closed", "2026-12-24", "2027-01-03"),
];

export default function EventCalendarMonthMonth() {
  return (
    <EventCalendar
      events={events}
      calendars={calendars}
      defaultDate="2026-12-16"
      views={["month"]}
      className="w-full max-w-5xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
        <EventCalendarLegend />
      </EventCalendarHeader>
      <EventCalendarContent>
        <EventCalendarMonth />
      </EventCalendarContent>
    </EventCalendar>
  );
}
