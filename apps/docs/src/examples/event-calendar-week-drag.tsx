"use client";

import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarDay,
  EventCalendarHeader,
  EventCalendarNav,
  EventCalendarTitle,
  EventCalendarViews,
  EventCalendarWeek,
} from "glowyx-ui";
import { useState } from "react";

const planned: CalendarEvent[] = [
  { id: "a", title: "Swimming", start: "2026-12-14T17:00", end: "2026-12-14T18:00" },
  { id: "b", title: "Dentist", start: "2026-12-15T09:30", end: "2026-12-15T10:15" },
  { id: "c", title: "Bake for school", start: "2026-12-17T15:00", end: "2026-12-17T17:00" },
  { id: "d", title: "Grandma visits", start: "2026-12-18", end: "2026-12-20", tone: "success" },
  // One that can't be moved.
  {
    id: "e",
    title: "School play",
    start: "2026-12-17T10:00",
    end: "2026-12-17T12:00",
    readOnly: true,
    tone: "default",
  },
];

export default function EventCalendarWeekDrag() {
  const [events, setEvents] = useState(planned);
  return (
    <EventCalendar
      events={events}
      defaultDate="2026-12-16"
      views={["week", "day"]}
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
      <EventCalendarContent view="week">
        <EventCalendarWeek />
      </EventCalendarContent>
      <EventCalendarContent view="day">
        <EventCalendarDay />
      </EventCalendarContent>
    </EventCalendar>
  );
}
