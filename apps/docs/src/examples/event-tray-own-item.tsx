"use client";

import {
  Avatar,
  AvatarFallback,
  EventCalendar,
  EventCalendarAgenda,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarTitle,
  type EventDragItem,
  EventTray,
} from "glowyx-ui";
import { useState } from "react";

interface Visit {
  who: string;
  short: string;
}

const visits: EventDragItem<Visit>[] = [
  { id: "1", title: "Fix the tap", duration: 60, data: { who: "Ms Okafor", short: "MO" } },
  { id: "2", title: "New boiler", duration: 240, data: { who: "Mr Lindqvist", short: "ML" } },
];

export default function EventTrayOwnItem() {
  const [open, setOpen] = useState("");
  return (
    <div className="flex w-full max-w-4xl flex-col gap-3">
      <EventCalendar
        events={[
          {
            id: "a",
            title: "Van to the garage",
            start: "2026-12-16T08:00",
            end: "2026-12-16T09:00",
          },
        ]}
        defaultDate="2026-12-16"
        views={["agenda"]}
        onEventPlace={() => {}}
        className="w-full"
      >
        <EventCalendarHeader>
          <EventCalendarTitle />
        </EventCalendarHeader>
        <EventTray
          items={visits}
          label="Asked for a visit"
          onItemPress={({ data }) => setOpen(data?.who ?? "")}
          renderItem={({ title, data }) => (
            <span className="flex min-w-0 items-center gap-2">
              <Avatar size="sm">
                <AvatarFallback>{data?.short}</AvatarFallback>
              </Avatar>
              <span className="min-w-0">
                <span className="block font-medium">{title}</span>
                <span className="block text-muted-foreground text-xs">{data?.who}</span>
              </span>
            </span>
          )}
        >
          <EventCalendarContent>
            <EventCalendarAgenda />
          </EventCalendarContent>
        </EventTray>
      </EventCalendar>
      <p className="min-h-5 text-muted-foreground text-sm">{open && `Pressed: ${open}`}</p>
    </div>
  );
}
