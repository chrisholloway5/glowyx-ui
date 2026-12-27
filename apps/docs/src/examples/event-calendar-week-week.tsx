"use client";

import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarNav,
  type EventCalendarSource,
  EventCalendarTitle,
  EventCalendarWeek,
} from "glowyx-ui";

const calendars: EventCalendarSource[] = [
  { id: "shop", label: "Shop" },
  { id: "press", label: "Printer", tone: "chart-2" },
  { id: "readings", label: "Readings", tone: "chart-4" },
];
const events: CalendarEvent[] = [
  {
    id: "fair",
    calendarId: "readings",
    title: "Winter book fair",
    start: "2026-12-16",
    end: "2026-12-18",
  },
  {
    id: "plan",
    calendarId: "shop",
    title: "Plan the week",
    start: "2026-12-14T09:00",
    end: "2026-12-14T10:00",
  },
  {
    id: "stock",
    calendarId: "shop",
    title: "Count the stock",
    start: "2026-12-14T13:00",
    end: "2026-12-14T16:30",
  },
  {
    id: "proofs",
    calendarId: "press",
    title: "Proofs of the spring list",
    start: "2026-12-15T10:00",
    end: "2026-12-15T12:00",
  },
  {
    id: "call",
    calendarId: "press",
    title: "Call the printer",
    start: "2026-12-15T11:00",
    end: "2026-12-15T11:30",
  },
  {
    id: "lunch",
    calendarId: "shop",
    title: "Lunch with Mira",
    start: "2026-12-17T12:30",
    end: "2026-12-17T13:30",
  },
  {
    id: "delivery",
    calendarId: "press",
    title: "Delivery",
    start: "2026-12-18T09:15",
    end: "2026-12-18T09:45",
  },
  {
    id: "night",
    calendarId: "readings",
    title: "Long night of poems",
    start: "2026-12-18T20:00",
    end: "2026-12-19T01:00",
  },
];
const open = [{ start: "09:00", end: "18:00" }];

export default function EventCalendarWeekWeek() {
  return (
    <EventCalendar
      events={events}
      calendars={calendars}
      defaultDate="2026-12-17"
      views={["week"]}
      className="w-full max-w-4xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <EventCalendarWeek businessHours={{ 1: open, 2: open, 3: open, 4: open, 5: open }} />
      </EventCalendarContent>
    </EventCalendar>
  );
}
