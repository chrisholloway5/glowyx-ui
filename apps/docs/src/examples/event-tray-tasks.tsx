"use client";

import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarNav,
  EventCalendarTitle,
  EventCalendarWeek,
  type EventDragItem,
  EventTray,
} from "glowyx-ui";
import { useState } from "react";

export default function EventTrayTasks() {
  const [tasks, setTasks] = useState<EventDragItem[]>([
    { id: "gate", title: "Paint the gate", duration: 90 },
    { id: "invoices", title: "Write the invoices", duration: 45, tone: "info" },
    { id: "call", title: "Call the insurance", duration: 15, tone: "warning" },
    { id: "fair", title: "Craft fair in Ghent", duration: { days: 2 }, tone: "success" },
  ]);
  const [events, setEvents] = useState<CalendarEvent[]>([
    { id: "swim", title: "Swimming", start: "2026-12-14T17:00", end: "2026-12-14T18:00" },
    { id: "dentist", title: "Dentist", start: "2026-12-16T09:30", end: "2026-12-16T10:15" },
    { id: "bake", title: "Bake for school", start: "2026-12-17T15:00", end: "2026-12-17T17:00" },
  ]);
  return (
    <EventCalendar
      events={events}
      defaultDate="2026-12-16"
      views={["week"]}
      onEventChange={(event, change) =>
        setEvents((all) => all.map((own) => (own.id === event.id ? { ...own, ...change } : own)))
      }
      onEventPlace={({ id, title, tone }, change) => {
        setTasks((all) => all.filter((task) => task.id !== id));
        setEvents((all) => [...all, { id, title, tone, ...change }]);
      }}
      className="w-full max-w-5xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventTray items={tasks} collapsible>
        <EventCalendarContent>
          <EventCalendarWeek />
        </EventCalendarContent>
      </EventTray>
    </EventCalendar>
  );
}
