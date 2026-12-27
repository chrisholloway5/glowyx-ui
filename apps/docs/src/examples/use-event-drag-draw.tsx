"use client";

import { type CalendarEvent, eventSpan, layoutDayEvents, useEventDrag } from "glowyx-ui";
import { useRef, useState } from "react";

const zone = "Europe/London";
const days = [
  { date: "2026-12-21", name: "Mon 21" },
  { date: "2026-12-22", name: "Tue 22" },
  { date: "2026-12-23", name: "Wed 23" },
];
const booked: CalendarEvent[] = [
  { id: "1", title: "Quartet", start: "2026-12-21T09:00", end: "2026-12-21T11:00" },
  { id: "2", title: "Lessons", start: "2026-12-22T10:00", end: "2026-12-22T12:30" },
  {
    id: "3",
    title: "Piano tuner",
    start: "2026-12-23T09:00",
    end: "2026-12-23T10:00",
    readOnly: true,
  },
];
const [first, last] = [9 * 60, 17 * 60];

/** What a server would do: it takes a moment. */
const save = () => new Promise<void>((resolve) => setTimeout(resolve, 800));

export default function UseEventDragDraw() {
  const [events, setEvents] = useState(booked);
  const gridRef = useRef<HTMLDivElement>(null);
  const drag = useEventDrag({
    events,
    gridRef,
    timeZone: zone,
    snapMinutes: 30,
    labels: { newEvent: "New booking" },
    canDrop: (event) => {
      const span = eventSpan(event, zone);
      const isTaken = events.some((other) => {
        const taken = eventSpan(other, zone);
        return (
          other.id !== event.id &&
          taken.startDate === span.startDate &&
          taken.startMinute < span.endMinute &&
          span.startMinute < taken.endMinute
        );
      });
      return isTaken ? "The studio is taken" : true;
    },
    onCommit: async (event, change) => {
      await save();
      setEvents((all) =>
        all.map((other) => (other.id === event.id ? { ...other, ...change } : other)),
      );
    },
    onCreate: async (change) => {
      await save();
      setEvents((all) => [...all, { id: change.start, title: "New booking", ...change }]);
    },
  });

  return (
    <div className="w-full max-w-lg text-xs">
      <div ref={gridRef} className="grid grid-cols-3 rounded-lg border border-border bg-card">
        {days.map(({ date, name }) => (
          <div key={date} className="min-w-0 border-border not-first:border-s">
            <h3 className="border-border border-b p-2 text-center font-medium">{name}</h3>
            <div
              {...drag.getSlotProps({ date, startMinute: first, endMinute: last })}
              className="relative h-80 cursor-crosshair bg-[linear-gradient(var(--border)_1px,transparent_1px)] bg-size-[100%_12.5%]"
            >
              {layoutDayEvents(drag.events, date, zone).map(({ event, top, height }) => {
                const { style, ...props } = drag.getEventProps(event);
                return (
                  <button
                    key={event.id}
                    type="button"
                    {...props}
                    className="absolute inset-x-0.5 flex flex-col items-start overflow-hidden rounded-md border border-transparent bg-primary p-1.5 text-start font-medium text-primary-foreground focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card aria-describedby:cursor-grab data-dragging:z-10 data-dragging:shadow-lg data-pending:border-primary data-refused:border-destructive data-pending:border-dashed data-pending:bg-card data-refused:bg-card data-pending:text-foreground data-refused:text-foreground"
                    style={{
                      ...style,
                      top: `${((top - first) / (last - first)) * 100}%`,
                      height: `${(height / (last - first)) * 100}%`,
                    }}
                  >
                    <span className="max-w-full truncate">{event.title}</span>
                    <span
                      {...drag.getHandleProps(event, "end")}
                      className="absolute inset-x-0 bottom-0 h-1.5 cursor-ns-resize"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-muted-foreground">
        {drag.status === "pending"
          ? "Saving…"
          : "Draw in an empty place to book the studio. Two bookings can't overlap."}
      </p>
      {drag.region}
    </div>
  );
}
