// A week and a day in an app without Tailwind, for event-calendar.spec.ts.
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
  Popover,
  PopoverContent,
  PopoverTitle,
  useEventCalendar,
  useEventDrag,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Days() {
  const calendar = useEventCalendar();
  const drag = useEventDrag(calendar.dragOptions);
  const { range, settings } = calendar;
  if (!range) return null;
  const count = daysBetween(range.start, range.end) + 1;
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
      {Array.from({ length: count }, (_, i) => addDays(range.start, i)).map((date) => (
        <div
          key={date}
          data-testid={date}
          {...drag.getSlotProps({ date })}
          style={{ minHeight: 160 }}
        >
          {eventsOnDay(drag.events, date, settings.timeZone).map((event) => (
            <EventCalendarEvent key={event.id} event={event} {...drag.getEventProps(event)} />
          ))}
        </div>
      ))}
      {drag.region}
    </div>
  );
}

function App() {
  const [events, setEvents] = useState<CalendarEvent[]>([
    { id: "1", title: "Lunch", start: "2026-12-22T12:00", end: "2026-12-22T13:00" },
  ]);
  const [shown, setShown] = useState<{ title: string; element: HTMLElement }>();
  const [open, setOpen] = useState(false);
  return (
    <main style={{ padding: 10 }}>
      <EventCalendar
        events={events}
        defaultDate="2026-12-23"
        views={["week", "day"]}
        locale="en-GB"
        timeZone="Europe/London"
        onEventChange={(event, change) =>
          setEvents((all) => all.map((own) => (own.id === event.id ? { ...own, ...change } : own)))
        }
        onEventPress={({ title }, { element }) => {
          setShown({ title, element });
          setOpen(true);
        }}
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
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverContent anchor={shown?.element} finalFocus={() => shown?.element ?? null}>
          <PopoverTitle>{shown?.title}</PopoverTitle>
          <button type="button">Edit</button>
        </PopoverContent>
      </Popover>
      <input aria-label="Outside" />
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
