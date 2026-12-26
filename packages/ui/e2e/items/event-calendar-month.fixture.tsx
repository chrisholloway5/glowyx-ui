// A month whose events can be moved, stretched, drawn and pressed, for event-calendar-month.spec.ts.
import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarDay,
  EventCalendarHeader,
  EventCalendarMonth,
  EventCalendarNav,
  EventCalendarTitle,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const hour = (title: string, date: string, from: number): CalendarEvent => ({
  id: title.toLowerCase(),
  title,
  start: `${date}T${from}:00`,
  end: `${date}T${from + 1}:00`,
});
const start: CalendarEvent[] = [
  { id: "trip", title: "Trip", start: "2026-12-10", end: "2026-12-15" },
  hour("Lunch", "2026-12-08", 12),
  ...["One", "Two", "Three", "Four", "Five", "Six"].map((title, i) =>
    hour(title, "2026-12-17", 10 + i),
  ),
  { ...hour("Fixed", "2026-12-22", 10), readOnly: true },
];

function App() {
  const [events, setEvents] = useState(start);
  const [pressed, setPressed] = useState("nothing");
  const [width, setWidth] = useState(1000);
  const [height, setHeight] = useState<number>();
  const [isOpen, setIsOpen] = useState(true);
  return (
    <main style={{ padding: 10 }}>
      <button type="button" onClick={() => setWidth(300)}>
        Narrow
      </button>
      <button type="button" onClick={() => setHeight(560)}>
        Low
      </button>
      <button type="button" onClick={() => setIsOpen(!isOpen)}>
        Open or close
      </button>
      <div
        style={{ width, height, maxWidth: "100%", display: isOpen ? "block" : "none" }}
        data-testid="box"
      >
        <EventCalendar
          events={events}
          defaultDate="2026-12-16"
          views={["month", "day"]}
          locale="en-GB"
          timeZone="Europe/London"
          canDrop={({ start }) => (start.startsWith("2026-12-20") ? "Closed" : true)}
          onEventPress={({ title }) => setPressed(title)}
          onEventChange={(event, change) =>
            setEvents((all) =>
              all.map((own) => (own.id === event.id ? { ...own, ...change } : own)),
            )
          }
          onEventCreate={(change) =>
            setEvents((all) => [...all, { id: `new-${all.length}`, title: "Added", ...change }])
          }
          className="h-full"
        >
          <EventCalendarHeader>
            <EventCalendarTitle />
            <EventCalendarNav />
          </EventCalendarHeader>
          <EventCalendarContent view="month" className="min-h-0 flex-1">
            <EventCalendarMonth className="h-full" />
          </EventCalendarContent>
          <EventCalendarContent view="day">
            <EventCalendarDay />
          </EventCalendarContent>
        </EventCalendar>
      </div>
      <p>Pressed: {pressed}</p>
      <output>
        {events.map(({ id, start, end }) => (
          <span key={id}>
            {id} {start} {end};{" "}
          </span>
        ))}
      </output>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
