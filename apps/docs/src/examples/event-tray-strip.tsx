"use client";

import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarTitle,
  EventCalendarWeek,
  type EventDragItem,
  EventTray,
} from "glowyx-ui";
import { useState } from "react";

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

export default function EventTrayStrip() {
  const [shifts, setShifts] = useState<EventDragItem[]>([
    { id: "early", title: "Early shift", duration: 240 },
    { id: "late", title: "Late shift", duration: 240, tone: "info" },
    { id: "cover", title: "Cover for Noor", duration: 180, tone: "warning" },
  ]);
  const [events, setEvents] = useState<CalendarEvent[]>([
    { id: "delivery", title: "Delivery", start: "2026-12-15T08:00", end: "2026-12-15T09:00" },
  ]);
  return (
    <EventCalendar
      events={events}
      defaultDate="2026-12-14"
      views={["week"]}
      timeZone="Europe/Lisbon"
      canDrop={({ start }) => new Date(start).getUTCDay() !== 0 || "Closed on Sundays"}
      onEventPlace={async ({ id, title, tone }, change) => {
        // The server takes its time, and doesn't want anybody to cover for Noor.
        await wait(1200);
        if (id === "cover") throw new Error("Refused");
        setShifts((all) => all.filter((shift) => shift.id !== id));
        setEvents((all) => [...all, { id, title, tone, ...change }]);
      }}
      size="sm"
      className="w-full max-w-4xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
      </EventCalendarHeader>
      <EventTray items={shifts} label="Open shifts" side="strip">
        <EventCalendarContent>
          <EventCalendarWeek />
        </EventCalendarContent>
      </EventTray>
    </EventCalendar>
  );
}
