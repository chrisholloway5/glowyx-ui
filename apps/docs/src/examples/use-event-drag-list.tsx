"use client";

import { addDays, type CalendarEvent, eventsOnDay, formatDate, useEventDrag } from "glowyx-ui";
import { useRef, useState } from "react";

const days = Array.from({ length: 4 }, (_, i) => addDays("2026-12-21", i));
const box =
  "w-full min-h-6 cursor-grab rounded-md border border-border bg-card px-2 py-1 text-start text-xs focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring data-dragging:border-primary";

export default function UseEventDragList() {
  const [tasks, setTasks] = useState([
    { id: "windows", title: "Clean the windows", duration: { days: 1 } },
    { id: "lights", title: "Hang up the lights", duration: { days: 2 } },
    { id: "gate", title: "Paint the gate", duration: { days: 1 } },
  ]);
  const [events, setEvents] = useState<CalendarEvent[]>([
    { id: "sign", title: "Mend the sign", start: "2026-12-22", end: "2026-12-22" },
  ]);
  const gridRef = useRef<HTMLUListElement>(null);
  const drag = useEventDrag({
    events,
    gridRef,
    timeZone: "Europe/London",
    onCommit: (event, change) =>
      setEvents((all) =>
        all.map((other) => (other.id === event.id ? { ...other, ...change } : other)),
      ),
    onPlace: ({ id, title }, change) => {
      setTasks((all) => all.filter((task) => task.id !== id));
      setEvents((all) => [...all, { id, title, ...change }]);
    },
  });

  return (
    <div className="grid w-full max-w-xl grid-cols-1 gap-4 text-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div>
        <h3 className="mb-2 font-medium">To plan</h3>
        <ul className="grid gap-1.5">
          {tasks.map((task) => (
            <li key={task.id}>
              <button type="button" {...drag.getSourceProps(task)} className={`relative ${box}`}>
                {task.title}
              </button>
            </li>
          ))}
        </ul>
        {tasks.length === 0 && <p className="text-muted-foreground">Everything is planned.</p>}
      </div>
      <ul
        ref={gridRef}
        className="grid min-w-0 content-start rounded-lg border border-border bg-card"
      >
        {days.map((date) => (
          <li
            key={date}
            {...drag.getSlotProps({ date })}
            className="flex min-h-14 min-w-0 flex-wrap gap-x-3 gap-y-1 border-border p-2 not-first:border-t"
          >
            <span className="w-14 shrink-0 text-muted-foreground" suppressHydrationWarning>
              {formatDate(date, { locale: "en-GB", parts: { weekday: "short", day: "numeric" } })}
            </span>
            <span className="grid min-w-24 flex-1 content-start gap-1">
              {eventsOnDay(drag.events, date, "Europe/London").map((event) => (
                <button key={event.id} type="button" {...drag.getEventProps(event)} className={box}>
                  {event.title}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
      {drag.region}
    </div>
  );
}
