import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarNav,
  type EventCalendarProps,
  EventCalendarTitle,
  EventCalendarWeek,
  type EventDragItem,
  EventTray,
  type EventTrayProps,
} from "glowyx-ui";
import { useState } from "react";

const tasks: EventDragItem[] = [
  { id: "gate", title: "Paint the gate", duration: 90 },
  { id: "call", title: "Call the bank", duration: 15, tone: "warning" },
  { id: "fair", title: "Craft fair", duration: { days: 2 }, tone: "success" },
];
const planned: CalendarEvent[] = [
  { id: "lunch", title: "Lunch", start: "2026-12-15T12:00", end: "2026-12-15T13:00" },
  {
    id: "fixed",
    title: "Fixed",
    start: "2026-12-14T10:00",
    end: "2026-12-14T11:00",
    readOnly: true,
  },
];

interface PlannerProps extends Partial<Omit<EventTrayProps, "items">> {
  first?: EventDragItem[];
  calendar?: Partial<EventCalendarProps>;
}

function Planner({ first = tasks, calendar, ...tray }: PlannerProps) {
  const [items, setItems] = useState(first);
  const [events, setEvents] = useState(planned);
  return (
    <main style={{ padding: 10 }}>
      <EventCalendar
        events={events}
        defaultDate="2026-12-16"
        views={["week"]}
        locale="en-GB"
        timeZone="Europe/London"
        onEventChange={(event, change) =>
          setEvents((all) => all.map((own) => (own.id === event.id ? { ...own, ...change } : own)))
        }
        onEventPlace={({ id, title, tone }, change) => {
          setItems((all) => all.filter((item) => item.id !== id));
          setEvents((all) => [...all, { id, title, tone, ...change }]);
        }}
        {...calendar}
      >
        <EventCalendarHeader>
          <EventCalendarTitle />
          <EventCalendarNav />
        </EventCalendarHeader>
        <EventTray
          onEventUnplace={(event, { item }) => {
            setEvents((all) => all.filter(({ id }) => id !== event.id));
            setItems((all) => [...all, item]);
          }}
          {...tray}
          items={items}
        >
          <EventCalendarContent>
            <EventCalendarWeek />
          </EventCalendarContent>
        </EventTray>
      </EventCalendar>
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

export const Column = () => <Planner />;
export const Strip = () => <Planner side="strip" collapsible />;

/** More than fits, with one word that is wider than its card, and a name of a list that is too. */
export const Long = () => (
  <Planner
    label={`To plan ${"W".repeat(40)}`}
    collapsible
    first={Array.from({ length: 30 }, (_, i) => ({
      id: `long-${i}`,
      title: i === 0 ? "W".repeat(60) : `${i} ${"Something long to do ".repeat(6)}`,
      duration: 30,
    }))}
  />
);
