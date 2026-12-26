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
} from "glowyx-ui";
import { useRef, useState } from "react";

/** Your server, which answers with the events of some days. */
async function fetchEvents(start: string, end: string): Promise<CalendarEvent[]> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  const days = daysBetween(start, end) + 1;
  return Array.from({ length: days }, (_, i) => addDays(start, i)).flatMap((day, i) =>
    i % 7 < 5
      ? [{ id: `tour/${day}`, title: "Guided tour", start: `${day}T11:00`, end: `${day}T12:00` }]
      : [],
  );
}

export default function EventCalendarLoading() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const wanted = useRef("");

  const load = async ({ start, end }: { start: string; end: string }) => {
    wanted.current = start;
    setLoading(true);
    const next = await fetchEvents(start, end);
    // Somebody may have gone on to another week in the meantime.
    if (wanted.current !== start) return;
    setEvents(next);
    setLoading(false);
  };

  return (
    <EventCalendar
      events={events}
      loading={loading}
      onRangeChange={load}
      defaultDate="2026-12-23"
      views={["week"]}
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

/** A view of one's own: the days of the calendar side by side, or below each other where it is narrow. */
function Days() {
  const { range, events, settings, today } = useEventCalendar();
  if (!range) return <div className="min-h-60" />;
  const { locale, timeZone } = settings;
  const count = daysBetween(range.start, range.end) + 1;
  const days = Array.from({ length: count }, (_, i) => addDays(range.start, i));

  return (
    <ol className="grid @2xl/event-calendar:auto-cols-fr @2xl/event-calendar:grid-flow-col">
      {days.map((date) => (
        <li
          key={date}
          className="grid min-w-0 content-start gap-1.5 border-border p-2 not-first:border-t @2xl/event-calendar:min-h-60 @2xl/event-calendar:not-first:border-s @2xl/event-calendar:not-first:border-t-0"
        >
          <h3
            aria-current={date === today ? "date" : undefined}
            className="text-muted-foreground aria-[current]:font-medium aria-[current]:text-primary"
            suppressHydrationWarning
          >
            {formatDate(date, { locale, parts: { weekday: "short", day: "numeric" } })}
          </h3>
          {eventsOnDay(events, date, timeZone).map((event) => (
            <EventCalendarEvent key={event.id} event={event} />
          ))}
        </li>
      ))}
    </ol>
  );
}
