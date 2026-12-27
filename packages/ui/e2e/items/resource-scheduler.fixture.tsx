import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarNav,
  type EventCalendarProps,
  EventCalendarTitle,
  type EventDragItem,
  EventTray,
  isResourceFree,
  ResourceScheduler,
  type ResourceSchedulerProps,
} from "glowyx-ui";
import { useState } from "react";

const people = ["Ana", "Bo", "Chen", "Dilek"].map((label) => ({ id: label.toLowerCase(), label }));
const at = (id: string, resourceId: string, start: string, end: string): CalendarEvent => ({
  ...{ id, resourceId, start, end },
  title: `${id[0]?.toUpperCase()}${id.slice(1)}`,
});
const planned = [
  at("early", "ana", "2026-12-15T06:00", "2026-12-15T14:00"),
  at("leave", "bo", "2026-12-16", "2026-12-17"),
  at("trip", "chen", "2026-12-19", "2026-12-20"),
];

interface PlanProps extends Partial<Omit<EventCalendarProps, "events">> {
  first?: CalendarEvent[];
  plan?: Partial<ResourceSchedulerProps>;
  /** Lie beside the plan until somebody gives them a row. */
  tray?: EventDragItem[];
}

function Plan({ first = planned, plan, tray, ...calendar }: PlanProps) {
  const [events, setEvents] = useState(first);
  const [items, setItems] = useState(tray ?? []);
  const view = (
    <EventCalendarContent>
      <ResourceScheduler resources={people} {...plan} />
    </EventCalendarContent>
  );
  return (
    <main style={{ padding: 10 }}>
      <EventCalendar
        events={events}
        defaultDate="2026-12-16"
        views={["resources"]}
        locale="en-GB"
        timeZone="Europe/Berlin"
        canDrop={(event, { events }) =>
          isResourceFree(event, events, { timeZone: "Europe/Berlin", nights: plan?.nights }) ||
          "Not free then"
        }
        onEventChange={(event, change) =>
          setEvents((all) => all.map((own) => (own.id === event.id ? { ...own, ...change } : own)))
        }
        onEventCreate={(change) =>
          setEvents((all) => [...all, { id: `new-${all.length}`, title: "Added", ...change }])
        }
        onEventPlace={({ id, title }, change) => {
          setItems((all) => all.filter((item) => item.id !== id));
          setEvents((all) => [...all, { id, title, ...change }]);
        }}
        {...calendar}
      >
        <EventCalendarHeader>
          <EventCalendarTitle />
          <EventCalendarNav />
        </EventCalendarHeader>
        {tray ? (
          <EventTray items={items} label="To plan" side="strip">
            {view}
          </EventTray>
        ) : (
          view
        )}
      </EventCalendar>
      {events.length < 50 && (
        <output>
          {events.map(({ id, resourceId, start, end }) => (
            <span key={id}>
              {id} {resourceId} {start} {end};{" "}
            </span>
          ))}
        </output>
      )}
    </main>
  );
}

export const Week = () => <Plan />;

/** Bookings from noon to noon. */
export const Nights = () => (
  <Plan
    plan={{ nights: true }}
    first={[
      at("okafor", "ana", "2026-12-14", "2026-12-16"),
      at("sato", "bo", "2026-12-17", "2026-12-19"),
    ]}
  />
);

export const Hours = () => (
  <Plan
    first={[at("tour", "ana", "2026-12-16T09:00", "2026-12-16T11:00")]}
    plan={{ scale: "hour", startHour: 6, endHour: 18, scrollTo: "06:00" }}
    tray={[{ id: "pallets", title: "Pallets", duration: 90 }]}
  />
);

/** On the last Sunday of March the clocks go from 2 to 3. */
export const Clocks = () => (
  <Plan
    first={[at("night", "ana", "2026-03-29T01:00", "2026-03-29T04:00")]}
    defaultDate="2026-03-29"
    plan={{ scale: "hour", scrollTo: "00:00", unitWidth: 40 }}
  />
);

/** On the last Sunday of October they go from 3 back to 2. */
export const Autumn = () => (
  <Plan
    first={[at("tour", "ana", "2026-10-25T06:00:00Z", "2026-10-25T07:00:00Z")]}
    defaultDate="2026-10-25"
    plan={{ scale: "hour", scrollTo: "00:00", unitWidth: 40 }}
  />
);

/** Two days of hours, with an event over the midnight between them and one of whole days. */
export const Midnight = () => (
  <Plan
    first={[
      at("night", "ana", "2026-12-16T22:00", "2026-12-17T06:00"),
      at("leave", "bo", "2026-12-16", "2026-12-16"),
    ]}
    plan={{ scale: "hour", scrollTo: "18:00", span: { unit: "day", count: 2 } }}
  />
);

/**
 * Somebody else books the same place while this one is on its way, and the server takes only the first.
 * The app shows the other's booking as soon as it hears of it.
 */
export function Two() {
  const [others, setOthers] = useState<CalendarEvent[]>([]);
  const [message, setMessage] = useState("");
  const other = at("other", "dilek", "2026-12-18", "2026-12-18");
  const all = [...planned, ...others];
  return (
    <>
      <button type="button" onClick={() => setOthers([other])}>
        The other is quicker
      </button>
      <button type="button" onClick={() => setTimeout(() => setOthers([other]), 700)}>
        The other comes later
      </button>
      <p>{message}</p>
      <EventCalendar
        events={all}
        defaultDate="2026-12-16"
        views={["resources"]}
        locale="en-GB"
        timeZone="Europe/Berlin"
        canDrop={(event, { events }) =>
          isResourceFree(event, events, { timeZone: "Europe/Berlin" }) || "Not free then"
        }
        onEventChange={(_event, _change, { revert }) =>
          new Promise<void>((resolve) => {
            // The answer of a server that has given the place to the other one.
            setTimeout(() => {
              setOthers([other]);
              setMessage("Refused by the server");
              revert();
              resolve();
            }, 700);
          })
        }
      >
        <EventCalendarContent>
          <ResourceScheduler resources={people} />
        </EventCalendarContent>
      </EventCalendar>
    </>
  );
}

const rows = Array.from({ length: 1000 }, (_, i) => ({ id: `r${i}`, label: `Row ${i}` }));
const many = Array.from({ length: 10_000 }, (_, i) => {
  const day = new Date(Date.UTC(2026, 0, 1 + ((i * 37) % 360))).toISOString().slice(0, 10);
  const until = new Date(Date.parse(day) + (i % 5) * 864e5).toISOString().slice(0, 10);
  return at(`e${i}`, `r${i % 1000}`, day, until);
});
export const Many = () => (
  <Plan first={many} plan={{ resources: rows, span: { unit: "year" }, rowHeight: "compact" }} />
);

export function Zoom() {
  const [scale, setScale] = useState<"day" | "week">("day");
  const [unitWidth, setUnitWidth] = useState(44);
  return (
    <>
      <button type="button" onClick={() => setUnitWidth(90)}>
        Closer
      </button>
      <button type="button" onClick={() => setScale("week")}>
        Weeks
      </button>
      <Plan
        first={[...planned, at("long", "dilek", "2026-01-10", "2026-11-20")]}
        plan={{ span: { unit: "year" }, scale, unitWidth: scale === "day" ? unitWidth : 88 }}
      />
    </>
  );
}

/** Names of any length, and more events on a day than there is room for in a line. */
export const Long = () => (
  <Plan
    first={["one", "two", "three", "four"].map((id) => ({
      ...at(id, "w", "2026-12-15T06:00", "2026-12-15T14:00"),
      title: `${id} ${"Something long to do ".repeat(4)}`,
    }))}
    plan={{
      rowHeight: "roomy",
      resources: [
        {
          id: "w",
          label: "W".repeat(40),
          description: "Somebody with a long description ".repeat(3),
        },
        { id: "x", label: "Maria del Carmen Fernández de la Vega y Montenegro" },
      ],
      background: [{ start: "2026-12-18", end: "2026-12-18", label: "W".repeat(60) }],
      renderTotal: (_, { minutes }) => `${minutes / 60} h`,
    }}
  />
);
