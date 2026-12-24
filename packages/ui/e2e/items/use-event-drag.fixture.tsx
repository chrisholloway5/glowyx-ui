// Three days of 24 hours in a box that scrolls, in an app without Tailwind, for use-event-drag.spec.ts.
import { type CalendarEvent, layoutDayEvents, useEventDrag } from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

const zone = "Europe/London";
const days = ["2026-12-21", "2026-12-22", "2026-12-23"];
/** An hour is 40 px high. */
const px = (minutes: number) => (minutes / 60) * 40;

function Grid() {
  const [events, setEvents] = useState<CalendarEvent[]>([
    { id: "lunch", title: "Lunch", start: "2026-12-21T02:00", end: "2026-12-21T03:00" },
    { id: "fixed", title: "Fixed", start: "2026-12-23T02:00", end: "2026-12-23T03:00" },
  ]);
  const [pressed, setPressed] = useState("");
  const gridRef = useRef<HTMLDivElement>(null);
  const change = (id: string, next: Partial<CalendarEvent>) =>
    setEvents((all) => all.map((own) => (own.id === id ? { ...own, ...next } : own)));
  const drag = useEventDrag({
    events,
    gridRef,
    timeZone: zone,
    locale: "en-GB",
    canMove: ({ id }) => id !== "fixed",
    canDrop: ({ start }) => (start.startsWith("2026-12-23") ? "Closed" : true),
    onCommit: (event, next) => change(event.id, next),
    onCreate: ({ start, end }) =>
      setEvents((all) => [...all, { id: "new", title: "New", start, end }]),
    onPlace: ({ id, title }, { start, end }) =>
      setEvents((all) => [...all, { id, title, start, end }]),
  });
  const last = drag.events.map(({ id, start, end }) => `${id} ${start} ${end}`);

  return (
    <main style={{ width: 340, padding: 10 }}>
      <button type="button" {...drag.getSourceProps({ id: "task", title: "Task" })}>
        Bring Task
      </button>
      <div data-testid="scroller" style={{ height: 320, overflowY: "auto", position: "relative" }}>
        <div ref={gridRef} style={{ display: "grid", gridTemplateColumns: "repeat(3, 100px)" }}>
          {days.map((date) => (
            <div
              key={date}
              data-testid={date}
              {...drag.getSlotProps({ date, startMinute: 0, endMinute: 1440 })}
              style={{ position: "relative", height: px(1440), boxShadow: "0 0 0 1px gray" }}
            >
              {layoutDayEvents(drag.events, date, zone).map(({ event, top, height }) => {
                const { style, ...props } = drag.getEventProps(event);
                return (
                  <button
                    key={event.id}
                    type="button"
                    {...props}
                    onClick={() => setPressed(event.title)}
                    style={{
                      ...style,
                      ...{ position: "absolute", insetInline: 0, top: px(top) },
                      height: px(height),
                    }}
                  >
                    {event.title}
                    <span
                      data-testid={`${event.id}-end`}
                      {...drag.getHandleProps(event, "end")}
                      style={{ position: "absolute", insetInline: 0, bottom: 0, height: 8 }}
                    />
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <output>{last.join(", ")}</output>
      <p>Pressed: {pressed || "nothing"}</p>
      {drag.region}
      {/* Something to scroll to. */}
      <div style={{ height: 900 }} />
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Grid />);
