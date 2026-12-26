"use client";

import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarDay,
  EventCalendarHeader,
  EventCalendarMonth,
  EventCalendarNav,
  EventCalendarTitle,
  EventCalendarViews,
  EventCalendarWeek,
} from "glowyx-ui";
import { useState } from "react";

const planned: CalendarEvent[] = [
  { id: "a", title: "Choir", start: "2026-12-03T19:00", end: "2026-12-03T21:00" },
  { id: "b", title: "Markets", start: "2026-12-11", end: "2026-12-13", tone: "warning" },
  { id: "c", title: "Rehearsal", start: "2026-12-15T18:00", end: "2026-12-15T21:00" },
  {
    id: "d",
    title: "Concert",
    start: "2026-12-18T20:00",
    end: "2026-12-18T22:00",
    tone: "success",
  },
  // One that can't be moved.
  {
    id: "e",
    title: "Hall is closed",
    start: "2026-12-24",
    end: "2026-12-27",
    readOnly: true,
    tone: "default",
  },
];

export default function EventCalendarMonthDrag() {
  const [events, setEvents] = useState(planned);
  return (
    <EventCalendar
      events={events}
      defaultDate="2026-12-15"
      views={["month", "week", "day"]}
      onEventChange={(event, change) =>
        setEvents((all) => all.map((own) => (own.id === event.id ? { ...own, ...change } : own)))
      }
      onEventCreate={(change) =>
        setEvents((all) => [...all, { id: crypto.randomUUID(), title: "New event", ...change }])
      }
      className="w-full max-w-4xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
        <EventCalendarViews />
      </EventCalendarHeader>
      <EventCalendarContent view="month">
        <EventCalendarMonth />
      </EventCalendarContent>
      <EventCalendarContent view="week">
        <EventCalendarWeek />
      </EventCalendarContent>
      <EventCalendarContent view="day">
        <EventCalendarDay />
      </EventCalendarContent>
    </EventCalendar>
  );
}
