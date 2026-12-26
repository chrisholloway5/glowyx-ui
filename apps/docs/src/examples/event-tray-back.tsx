"use client";

import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarMonth,
  EventCalendarNav,
  EventCalendarTitle,
  type EventDragItem,
  EventTray,
} from "glowyx-ui";
import { useState } from "react";

export default function EventTrayBack() {
  const [ideas, setIdeas] = useState<EventDragItem[]>([
    { id: "museum", title: "Museum of glass", duration: 120 },
  ]);
  const [events, setEvents] = useState<CalendarEvent[]>([
    { id: "castle", title: "Castle", start: "2026-12-08T10:00", end: "2026-12-08T13:00" },
    { id: "walk", title: "Walk in the dunes", start: "2026-12-10", end: "2026-12-11" },
    {
      id: "train",
      title: "Train home",
      start: "2026-12-12T16:00",
      end: "2026-12-12T19:00",
      // It is booked, so nobody can move it or take it out.
      readOnly: true,
      tone: "default",
    },
  ]);
  return (
    <EventCalendar
      events={events}
      defaultDate="2026-12-10"
      onEventChange={(event, change) =>
        setEvents((all) => all.map((own) => (own.id === event.id ? { ...own, ...change } : own)))
      }
      onEventPlace={({ id, title }, change) => {
        setIdeas((all) => all.filter((idea) => idea.id !== id));
        setEvents((all) => [...all, { id, title, ...change }]);
      }}
      className="w-full max-w-5xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventTray
        items={ideas}
        label="Ideas"
        labels={{ empty: "Every idea has its day" }}
        onEventUnplace={(event, { item }) => {
          setEvents((all) => all.filter(({ id }) => id !== event.id));
          setIdeas((all) => [...all, item]);
        }}
      >
        <EventCalendarContent>
          <EventCalendarMonth />
        </EventCalendarContent>
      </EventTray>
    </EventCalendar>
  );
}
