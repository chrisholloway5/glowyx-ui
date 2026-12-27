"use client";

import {
  addDays,
  type CalendarEvent,
  daysBetween,
  EventCalendar,
  EventCalendarContent,
  EventCalendarEvent,
  EventCalendarHeader,
  EventCalendarNav,
  EventCalendarTitle,
  eventsOnDay,
  formatDate,
  useEventCalendar,
  useEventDrag,
} from "glowyx-ui";
import { useState } from "react";

const start: CalendarEvent[] = [
  { id: "1", title: "Order the paper", start: "2026-12-21", end: "2026-12-21" },
  { id: "2", title: "Print the cards", start: "2026-12-22T09:00", end: "2026-12-22T12:00" },
  {
    id: "3",
    title: "Post them",
    start: "2026-12-23T14:00",
    end: "2026-12-23T15:00",
    tone: "success",
  },
  {
    id: "4",
    title: "Post office shut",
    start: "2026-12-25",
    end: "2026-12-26",
    readOnly: true,
    tone: "default",
  },
];

export default function EventCalendarDrag() {
  const [events, setEvents] = useState(start);

  return (
    <EventCalendar
      events={events}
      defaultDate="2026-12-23"
      views={["week"]}
      canDrop={(event) =>
        event.start.startsWith("2026-12-25") ? "Nobody works on the 25th" : true
      }
      onEventChange={(event, change) =>
        setEvents((all) =>
          all.map((other) => (other.id === event.id ? { ...other, ...change } : other)),
        )
      }
      onEventCreate={(change) =>
        setEvents((all) => [...all, { id: crypto.randomUUID(), title: "New task", ...change }])
      }
      className="w-full max-w-4xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <Days />
      </EventCalendarContent>
    </EventCalendar>
  );
}

/** A view of one's own whose events can be moved: a day is a slot, and an event keeps its time in it. */
function Days() {
  const calendar = useEventCalendar();
  const { range, settings, today } = calendar;
  const drag = useEventDrag(calendar.dragOptions);
  if (!range) return <div className="min-h-60" />;
  const { locale, timeZone } = settings;
  const count = daysBetween(range.start, range.end) + 1;
  const days = Array.from({ length: count }, (_, i) => addDays(range.start, i));

  return (
    <>
      <ol className="grid @2xl/event-calendar:auto-cols-fr @2xl/event-calendar:grid-flow-col">
        {days.map((date) => (
          <li
            key={date}
            {...drag.getSlotProps({ date })}
            className="grid min-w-0 content-start gap-1.5 border-border p-2 not-first:border-t @2xl/event-calendar:min-h-60 @2xl/event-calendar:not-first:border-s @2xl/event-calendar:not-first:border-t-0"
          >
            <h3
              aria-current={date === today ? "date" : undefined}
              className="text-muted-foreground aria-[current]:font-medium aria-[current]:text-primary"
              suppressHydrationWarning
            >
              {formatDate(date, { locale, parts: { weekday: "short", day: "numeric" } })}
            </h3>
            {eventsOnDay(drag.events, date, timeZone).map((event) => (
              <EventCalendarEvent key={event.id} event={event} {...drag.getEventProps(event)} />
            ))}
          </li>
        ))}
      </ol>
      {drag.region}
    </>
  );
}
