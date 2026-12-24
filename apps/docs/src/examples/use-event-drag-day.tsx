"use client";

import { type CalendarEvent, eventSpan, minutesToTime, useEventDrag } from "glowyx-ui";
import { useRef, useState } from "react";

const start: CalendarEvent[] = [
  { id: "bread", title: "Bake the bread", start: "2026-12-24T08:30", end: "2026-12-24T10:00" },
  {
    id: "doors",
    title: "Doors open",
    start: "2026-12-24T10:30",
    end: "2026-12-24T11:00",
    readOnly: true,
  },
  { id: "tasting", title: "Tasting for six", start: "2026-12-24T12:00", end: "2026-12-24T13:15" },
];
const first = 8;
const last = 15;
/** How high an hour is, in rem, so that it grows with the text. */
const hour = 3.25;
const hours = Array.from({ length: last - first }, (_, i) => first + i);

export default function UseEventDragDay() {
  const [events, setEvents] = useState(start);
  const gridRef = useRef<HTMLDivElement>(null);
  const drag = useEventDrag({
    events,
    gridRef,
    timeZone: "Europe/London",
    onCommit: (event, change) =>
      setEvents((all) =>
        all.map((other) => (other.id === event.id ? { ...other, ...change } : other)),
      ),
  });

  return (
    <div className="flex w-full max-w-sm gap-2 text-xs">
      <ol aria-hidden="true" className="text-muted-foreground tabular-nums">
        {hours.map((time) => (
          <li key={time} style={{ height: `${hour}rem` }}>
            {minutesToTime(time * 60)}
          </li>
        ))}
      </ol>
      <div ref={gridRef} className="min-w-0 flex-1">
        <div
          {...drag.getSlotProps({
            date: "2026-12-24",
            startMinute: first * 60,
            endMinute: last * 60,
          })}
          className="relative rounded-lg border border-border bg-card"
          style={{ height: `${hours.length * hour}rem` }}
        >
          {hours.slice(1).map((time, i) => (
            <div
              key={time}
              className="absolute inset-x-0 border-border border-t"
              style={{ top: `${(i + 1) * hour}rem` }}
            />
          ))}
          {drag.events.map((event) => {
            const { startMinute, minutes } = eventSpan(event, "Europe/London");
            const { style, ...props } = drag.getEventProps(event);
            const endMinute = startMinute + minutes;
            return (
              <button
                key={event.id}
                type="button"
                {...props}
                className="absolute inset-x-1 flex flex-col items-start overflow-hidden rounded-md border border-primary/40 bg-[color-mix(in_oklab,var(--primary)_15%,var(--card))] px-2.5 py-1 text-start transition-[top,height] duration-100 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring motion-reduce:transition-none aria-describedby:cursor-grab data-dragging:z-10 data-dragging:shadow-lg"
                style={{
                  ...style,
                  top: `calc(${((startMinute - first * 60) / 60) * hour}rem + 1px)`,
                  height: `calc(${(minutes / 60) * hour}rem - 2px)`,
                }}
              >
                <span className="max-w-full truncate font-medium">{event.title}</span>
                <span dir="auto" className="tabular-nums">
                  {minutesToTime(startMinute)} to {minutesToTime(endMinute)}
                </span>
                <span
                  {...drag.getHandleProps(event, "start")}
                  className="absolute inset-x-0 top-0 h-1.5 cursor-ns-resize"
                />
                <span
                  {...drag.getHandleProps(event, "end")}
                  className="absolute inset-x-0 bottom-0 h-1.5 cursor-ns-resize"
                />
              </button>
            );
          })}
        </div>
      </div>
      {drag.region}
    </div>
  );
}
