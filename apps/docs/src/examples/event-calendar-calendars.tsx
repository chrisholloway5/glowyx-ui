"use client";

import {
  addDays,
  type CalendarEvent,
  daysBetween,
  EventCalendar,
  EventCalendarContent,
  EventCalendarEvent,
  EventCalendarHeader,
  EventCalendarLegend,
  EventCalendarNav,
  type EventCalendarSource,
  EventCalendarTitle,
  eventsOnDay,
  formatDate,
  useEventCalendar,
} from "glowyx-ui";

const calendars: EventCalendarSource[] = [
  { id: "school", label: "School", tone: "chart-2" },
  { id: "sport", label: "Sport", tone: "chart-4" },
  { id: "family", label: "Family", tone: "chart-1" },
];
const events: CalendarEvent[] = [
  {
    id: "1",
    calendarId: "school",
    title: "Maths test",
    start: "2026-12-14T09:00",
    end: "2026-12-14T10:00",
  },
  {
    id: "2",
    calendarId: "sport",
    title: "Swimming",
    start: "2026-12-14T16:00",
    end: "2026-12-14T17:00",
  },
  { id: "3", calendarId: "school", title: "Class trip", start: "2026-12-15", end: "2026-12-16" },
  {
    id: "4",
    calendarId: "family",
    title: "Dentist",
    start: "2026-12-16T15:15",
    end: "2026-12-16T15:45",
  },
  {
    id: "5",
    calendarId: "sport",
    title: "Swimming",
    start: "2026-12-17T16:00",
    end: "2026-12-17T17:00",
  },
  {
    id: "6",
    calendarId: "school",
    title: "Winter concert",
    start: "2026-12-18T18:00",
    end: "2026-12-18T19:30",
  },
  {
    id: "7",
    calendarId: "family",
    title: "Aunt Maya visits",
    start: "2026-12-19",
    end: "2026-12-20",
  },
];

export default function EventCalendarCalendars() {
  return (
    <EventCalendar
      events={events}
      calendars={calendars}
      defaultDate="2026-12-16"
      views={["week"]}
      className="w-full max-w-4xl"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
        <EventCalendarLegend className="basis-full" />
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
