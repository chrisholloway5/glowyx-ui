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
import { MapPin, Repeat } from "lucide-react";

interface Shift {
  place: string;
  repeats?: boolean;
}

const events: CalendarEvent<Shift>[] = [
  {
    id: "market/2026-12-21",
    title: "Market stall",
    start: "2026-12-21T07:00",
    end: "2026-12-21T13:00",
    data: { place: "Harbour square", repeats: true },
  },
  {
    id: "delivery",
    title: "Deliver the hampers",
    start: "2026-12-22T09:00",
    end: "2026-12-22T12:00",
    data: { place: "Old town" },
  },
  {
    id: "market/2026-12-23",
    title: "Market stall",
    start: "2026-12-23T07:00",
    end: "2026-12-23T13:00",
    data: { place: "Station", repeats: true },
  },
];

export default function EventCalendarOwnEvent() {
  return (
    <EventCalendar
      events={events}
      defaultDate="2026-12-23"
      views={["week"]}
      eventVariant="outline"
      className="w-full max-w-4xl"
      labels={{ event: (title, when) => `${title}, ${when}` }}
      renderEvent={({ title, data }, { time }) => (
        <>
          <span className="flex w-full items-start gap-1 font-medium">
            <span className="min-w-0 flex-1 wrap-anywhere">{title}</span>
            {data?.repeats && <Repeat aria-hidden="true" className="mt-0.5 size-3 shrink-0" />}
          </span>
          <span className="tabular-nums" suppressHydrationWarning>
            {time}
          </span>
          <span className="flex items-start gap-1 text-muted-foreground">
            <MapPin aria-hidden="true" className="mt-0.5 size-3 shrink-0" />
            {data?.place}
          </span>
        </>
      )}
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
