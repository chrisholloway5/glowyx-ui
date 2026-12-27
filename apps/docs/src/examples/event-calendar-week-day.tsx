"use client";

import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarDay,
  EventCalendarHeader,
  EventCalendarNav,
  EventCalendarTitle,
} from "glowyx-ui";

const events: CalendarEvent[] = [
  { id: "duty", title: "Dr Osei is on call", start: "2026-12-17", end: "2026-12-17" },
  { id: "round", title: "Morning round", start: "2026-12-17T08:00", end: "2026-12-17T09:30" },
  {
    id: "scan",
    title: "Scan, room 4",
    start: "2026-12-17T09:00",
    end: "2026-12-17T09:30",
    tone: "info",
  },
  {
    id: "clinic",
    title: "Open clinic",
    start: "2026-12-17T10:00",
    end: "2026-12-17T12:30",
    tone: "success",
  },
  {
    id: "students",
    title: "Two students join",
    start: "2026-12-17T10:30",
    end: "2026-12-17T11:30",
    tone: "default",
  },
  { id: "notes", title: "Write the notes", start: "2026-12-17T13:30", end: "2026-12-17T14:00" },
];

export default function EventCalendarWeekDay() {
  return (
    <EventCalendar
      events={events}
      defaultDate="2026-12-17"
      views={["day"]}
      className="w-full max-w-md"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <EventCalendarDay startHour={7} endHour={19} hourHeight="roomy" />
      </EventCalendarContent>
    </EventCalendar>
  );
}
