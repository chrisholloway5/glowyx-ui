"use client";

import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarNav,
  EventCalendarTitle,
  isResourceFree,
  ResourceScheduler,
} from "glowyx-ui";
import { useState } from "react";

const rooms = [
  {
    id: "sea",
    label: "Sea side",
    children: [
      { id: "11", label: "Room 11", description: "Double, balcony" },
      { id: "12", label: "Room 12", description: "Double" },
      { id: "14", label: "Room 14", description: "Family, 4 beds" },
    ],
  },
  {
    id: "garden",
    label: "Garden side",
    children: [
      { id: "21", label: "Room 21", description: "Single" },
      { id: "22", label: "Room 22", description: "Double, step-free" },
    ],
  },
];

const stay = (
  resourceId: string,
  title: string,
  start: string,
  end: string,
  tone: CalendarEvent["tone"] = "brand",
): CalendarEvent => ({ id: `${resourceId}/${start}`, resourceId, title, start, end, tone });

// The last day is the one on which they leave.
const booked = [
  stay("11", "Okafor", "2026-12-12", "2026-12-16"),
  stay("11", "Lindholm", "2026-12-16", "2026-12-19"),
  stay("11", "Marchetti", "2026-12-19", "2026-12-28"),
  stay("12", "Being painted", "2026-12-14", "2026-12-18", "default"),
  stay("12", "Sato", "2026-12-20", "2026-12-23"),
  stay("14", "Van den Berg", "2026-12-15", "2026-12-22"),
  stay("21", "Rossi", "2026-12-17", "2026-12-18"),
  stay("22", "Novak", "2026-12-14", "2026-12-17"),
  stay("22", "Hassan", "2026-12-17", "2026-12-21"),
];

export default function ResourceSchedulerRooms() {
  const [stays, setStays] = useState(booked);
  return (
    <EventCalendar
      events={stays}
      defaultDate="2026-12-14"
      eventVariant="solid"
      views={["resources"]}
      canDrop={(event, { events }) => isResourceFree(event, events, { nights: true }) || "Taken"}
      onEventChange={(event, change) =>
        setStays((all) => all.map((own) => (own.id === event.id ? { ...own, ...change } : own)))
      }
      onEventCreate={(change) =>
        setStays((all) => [...all, { id: crypto.randomUUID(), title: "New guest", ...change }])
      }
      className="w-full max-w-5xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <ResourceScheduler
          resources={rooms}
          span={{ unit: "day", count: 14 }}
          nights
          labels={{ resources: "Rooms", row: "Room", starts: "Arrival", ends: "Departure" }}
        />
      </EventCalendarContent>
    </EventCalendar>
  );
}
