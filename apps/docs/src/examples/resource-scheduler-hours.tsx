"use client";

import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarNav,
  EventCalendarTitle,
  type EventDragItem,
  EventTray,
  isResourceFree,
  ResourceScheduler,
} from "glowyx-ui";
import { TruckIcon } from "lucide-react";
import { useState } from "react";

const vans = [
  { id: "v1", label: "Van 1", description: "3.5 t" },
  { id: "v2", label: "Van 2", description: "3.5 t, cooled" },
  { id: "v3", label: "Van 3", description: "7.5 t" },
].map((van) => ({ ...van, media: <TruckIcon className="size-4 text-muted-foreground" /> }));

const tour = (id: string, resourceId: string, title: string, from: string, to: string) => ({
  ...{ id, resourceId, title, start: `2026-12-16T${from}`, end: `2026-12-16T${to}` },
});

export default function ResourceSchedulerHours() {
  const [open, setOpen] = useState<EventDragItem[]>([
    { id: "pallets", title: "Pallets to Ghent", duration: 150 },
    { id: "flowers", title: "Flowers, wedding", duration: 60, tone: "warning" },
  ]);
  const [tours, setTours] = useState<CalendarEvent[]>([
    tour("a", "v1", "Bakeries", "06:00", "09:30"),
    tour("b", "v1", "Harbour", "10:15", "12:00"),
    tour("c", "v2", "Fish market", "05:30", "08:00"),
    tour("d", "v2", "Restaurants", "09:00", "11:45"),
    { ...tour("e", "v3", "At the garage", "07:00", "13:00"), readOnly: true, tone: "default" },
  ]);
  const isFree = (event: CalendarEvent) => isResourceFree(event, tours);
  return (
    <EventCalendar
      events={tours}
      defaultDate="2026-12-16"
      views={["resources"]}
      canDrop={(event) => isFree(event) || "This van is out then"}
      onEventChange={(event, change) =>
        setTours((all) => all.map((own) => (own.id === event.id ? { ...own, ...change } : own)))
      }
      onEventPlace={({ id, title, tone }, change) => {
        const added = { id, title, tone, ...change };
        // Given a time in its panel it has no van yet, so it goes to the first that is free.
        const van = vans.find((one) => isFree({ ...added, resourceId: one.id }));
        const resourceId = change.resourceId ?? van?.id;
        if (!resourceId) return;
        setOpen((all) => all.filter((item) => item.id !== id));
        setTours((all) => [...all, { ...added, resourceId }]);
      }}
      className="w-full max-w-5xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventTray items={open} label="No van yet">
        <EventCalendarContent>
          <ResourceScheduler
            resources={vans}
            scale="hour"
            startHour={5}
            endHour={20}
            scrollTo="05:00"
            labels={{ resources: "Vans", row: "Van" }}
          />
        </EventCalendarContent>
      </EventTray>
    </EventCalendar>
  );
}
