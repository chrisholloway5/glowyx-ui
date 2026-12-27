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
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  useEventCalendar,
} from "glowyx-ui";
import { useState } from "react";

interface Course {
  room: string;
  about: string;
}

const events: CalendarEvent<Course>[] = [
  {
    id: "clay",
    title: "Working with clay",
    start: "2026-12-21T17:00",
    end: "2026-12-21T19:00",
    data: { room: "Workshop", about: "For beginners. Clay and tools are there, an apron helps." },
  },
  {
    id: "print",
    title: "Lino printing",
    start: "2026-12-22T18:00",
    end: "2026-12-22T20:00",
    data: { room: "Room 3", about: "Two colours on paper. Bring a drawing of your own." },
  },
  {
    id: "open",
    title: "Open studio",
    start: "2026-12-23T10:00",
    end: "2026-12-23T16:00",
    data: { room: "Workshop", about: "Come and go as you like. Somebody is there to help." },
  },
];

export default function EventCalendarDetails() {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<{ event: CalendarEvent<Course>; element: HTMLElement }>();

  return (
    <>
      <EventCalendar
        events={events}
        defaultDate="2026-12-23"
        views={["week"]}
        onEventPress={(event, { element }) => {
          setShown({ event, element });
          setOpen(true);
        }}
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
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverContent anchor={shown?.element} finalFocus={() => shown?.element ?? null}>
          <PopoverTitle>{shown?.event.title}</PopoverTitle>
          <PopoverDescription>
            {shown?.event.data?.room}. {shown?.event.data?.about}
          </PopoverDescription>
        </PopoverContent>
      </Popover>
    </>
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
