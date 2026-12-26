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
  EventCalendarViews,
  eventsOnDay,
  formatDate,
  useEventCalendar,
} from "glowyx-ui";

const events: CalendarEvent[] = [
  { id: "plan", title: "Plan the week", start: "2026-12-21T09:00", end: "2026-12-21T09:30" },
  { id: "photo", title: "Photo session", start: "2026-12-22T13:00", end: "2026-12-22T15:00" },
  {
    id: "call",
    title: "Call with the printer",
    start: "2026-12-22T10:00",
    end: "2026-12-22T10:30",
  },
  { id: "lunch", title: "Team lunch", start: "2026-12-23T12:00", end: "2026-12-23T13:30" },
  { id: "closed", title: "Studio closed", start: "2026-12-24", end: "2026-12-27", tone: "default" },
  { id: "back", title: "Back at work", start: "2026-12-28T09:00", end: "2026-12-28T10:00" },
];

export default function EventCalendarBasic() {
  return (
    <EventCalendar
      events={events}
      defaultDate="2026-12-23"
      views={["week", "day"]}
      className="w-full max-w-4xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
        <EventCalendarViews />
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
