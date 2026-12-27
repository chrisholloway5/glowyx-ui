"use client";

import { addDays, type CalendarEvent, EventCalendarAgenda, useToday } from "glowyx-ui";
import { useState } from "react";

const tours = ["Harbour by boat", "The old town on foot", "Behind the scenes of the theatre"];

/** A tour each third day, from so many days before today to so many after it. Yours come from a server. */
function toursAround(today: string, before: number, after: number): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  for (let day = Math.ceil(-before / 3) * 3; day < after; day += 3) {
    const [date, hour] = [addDays(today, day), 10 + Math.abs(day % 5)];
    const title = tours[Math.abs(day / 3) % 3] ?? "";
    events.push({ id: date, title, start: `${date}T${hour}:00`, end: `${date}T${hour}:45` });
  }
  return events;
}
const answer = () => new Promise((resolve) => setTimeout(resolve, 700));

export default function EventCalendarAgendaWithMore() {
  const today = useToday();
  const [{ before, after }, setDays] = useState({ before: 0, after: 14 });

  return (
    <section
      aria-label="Guided tours"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls has to be reached by keyboard
      tabIndex={0}
      className="h-96 w-full max-w-xl overflow-y-auto rounded-xl border border-border px-2 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      {today && (
        <EventCalendarAgenda
          events={toursAround(today, before, after)}
          from={addDays(today, -before)}
          span={before + after}
          onReachEnd={async () => {
            await answer();
            setDays({ before, after: after + 14 });
          }}
          onShowEarlier={async () => {
            await answer();
            setDays({ before: before + 14, after });
          }}
        />
      )}
    </section>
  );
}
