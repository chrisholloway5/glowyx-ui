// A week whose events can be moved, stretched, drawn and pressed, for event-calendar-week.spec.ts.
import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarDay,
  EventCalendarHeader,
  EventCalendarNav,
  EventCalendarTitle,
  EventCalendarViews,
  EventCalendarWeek,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const whole = (title: string): CalendarEvent => ({
  ...{ id: title.toLowerCase(), title, start: "2026-12-17", end: "2026-12-17" },
});
const start: CalendarEvent[] = [
  { id: "lunch", title: "Lunch", start: "2026-12-15T12:00", end: "2026-12-15T13:00" },
  { id: "talk", title: "Long talk", start: "2026-12-16T10:00", end: "2026-12-16T12:00" },
  { id: "call", title: "Short call", start: "2026-12-16T10:30", end: "2026-12-16T11:30" },
  { id: "night", title: "Night shift", start: "2026-12-18T21:00", end: "2026-12-19T03:00" },
  ...["Fair", "Trip", "Leave", "Move"].map(whole),
  { ...whole("Fixed"), start: "2026-12-14T16:00", end: "2026-12-14T17:00", readOnly: true },
];

function App() {
  const [events, setEvents] = useState(start);
  const [pressed, setPressed] = useState("nothing");
  const [width, setWidth] = useState(1000);
  const [isOpen, setIsOpen] = useState(true);
  const [locale, setLocale] = useState("en-GB");
  return (
    <main style={{ padding: 10 }}>
      <button type="button" onClick={() => setWidth(340)}>
        Narrow
      </button>
      <button
        type="button"
        onClick={() => {
          setWidth(655);
          setLocale("en-US");
        }}
      >
        American
      </button>
      <button type="button" onClick={() => setIsOpen(!isOpen)}>
        Open or close
      </button>
      <div style={{ width, maxWidth: "100%", display: isOpen ? "block" : "none" }}>
        <EventCalendar
          events={events}
          defaultDate="2026-12-16"
          views={["week", "day"]}
          locale={locale}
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
        >
          <EventCalendarHeader>
            <EventCalendarTitle />
            <EventCalendarNav />
            <EventCalendarViews />
          </EventCalendarHeader>
          <EventCalendarContent view="week">
            <EventCalendarWeek />
          </EventCalendarContent>
          <EventCalendarContent view="day">
            <EventCalendarDay startHour={9} endHour={17} />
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
