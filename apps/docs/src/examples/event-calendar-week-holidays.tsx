"use client";

import {
  type CalendarEvent,
  EventCalendar,
  type EventCalendarBackground,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarNav,
  EventCalendarTitle,
  EventCalendarWeek,
} from "glowyx-ui";

const events: CalendarEvent[] = [
  { id: "team", title: "Team meeting", start: "2026-12-21T09:30", end: "2026-12-21T10:30" },
  { id: "budget", title: "Budget", start: "2026-12-22T14:00", end: "2026-12-22T15:30" },
  { id: "bye", title: "Mulled wine", start: "2026-12-23T16:00", end: "2026-12-23T17:30" },
];
const background: EventCalendarBackground[] = [
  { start: "2026-12-24", end: "2026-12-25", label: "Christmas", tone: "success" },
  { start: "2026-12-22T09:00", end: "2026-12-22T12:00", label: "Ines is away", tone: "warning" },
];

export default function EventCalendarWeekHolidays() {
  return (
    <EventCalendar
      events={events}
      defaultDate="2026-12-21"
      views={["week"]}
      className="w-full max-w-3xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <EventCalendarWeek days="work" startHour={8} endHour={18} background={background} />
      </EventCalendarContent>
    </EventCalendar>
  );
}
