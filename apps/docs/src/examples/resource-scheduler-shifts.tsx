"use client";

import {
  Avatar,
  AvatarFallback,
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

const team = [
  { id: "ana", label: "Ana Duarte", description: "Baker" },
  { id: "bo", label: "Bo Lindqvist", description: "Baker" },
  { id: "chen", label: "Chen Yu", description: "Counter" },
  { id: "dilek", label: "Dilek Aydın", description: "Counter" },
  { id: "ewan", label: "Ewan Reid", description: "Driver" },
].map((person) => ({
  ...person,
  media: (
    <Avatar size="sm">
      <AvatarFallback>{person.label.replace(/(\p{L})\p{L}* (\p{L}).*/u, "$1$2")}</AvatarFallback>
    </Avatar>
  ),
}));

const early = { title: "Early", tone: "info" } as const;
const late = { title: "Late", tone: "warning" } as const;
const shift = (who: string, day: number, kind: typeof early | typeof late): CalendarEvent => ({
  id: `${who}-${day}`,
  ...kind,
  start: `2026-12-${day}T${kind === early ? "05:00" : "12:30"}`,
  end: `2026-12-${day}T${kind === early ? "13:00" : "20:00"}`,
  resourceId: who,
});
const planned = [
  ...[14, 15, 16, 17].map((day) => shift("ana", day, early)),
  ...[16, 17, 18, 19].map((day) => shift("bo", day, early)),
  ...[14, 15, 18, 19].map((day) => shift("chen", day, late)),
  ...[15, 16, 17].map((day) => shift("dilek", day, late)),
  ...[14, 18].map((day) => shift("ewan", day, early)),
];

const hours = new Intl.NumberFormat("en", { style: "unit", unit: "hour" });

export default function ResourceSchedulerShifts() {
  const [shifts, setShifts] = useState(planned);
  return (
    <EventCalendar
      events={shifts}
      defaultDate="2026-12-16"
      weekStartsOn={1}
      views={["resources"]}
      canDrop={(event, { events }) => isResourceFree(event, events) || "Already at work then"}
      onEventChange={(event, change) =>
        setShifts((all) => all.map((own) => (own.id === event.id ? { ...own, ...change } : own)))
      }
      onEventCreate={({ start, resourceId = "" }) =>
        setShifts((all) => [
          ...all,
          { ...shift(resourceId, Number(start.slice(8, 10)), late), id: crypto.randomUUID() },
        ])
      }
      className="w-full max-w-5xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <ResourceScheduler
          resources={team}
          rowHeight="roomy"
          renderTotal={(_, { minutes }) => hours.format(minutes / 60)}
          labels={{
            resources: "Team",
            row: "Who",
            events: (count) => (count === 1 ? "1 shift" : `${count || "no"} shifts`),
          }}
        />
      </EventCalendarContent>
    </EventCalendar>
  );
}
