import {
  EventCalendar,
  EventCalendarContent,
  EventCalendarHeader,
  EventCalendarTitle,
  EventCalendarWeek,
  type EventDragItem,
  EventTray,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type eventTray from "../content/items/event-tray.ts";

const items: EventDragItem[] = [
  { id: "gate", title: "Paint the gate", duration: 90 },
  { id: "call", title: "Call the insurance", duration: 15, tone: "warning" },
  { id: "fair", title: "Craft fair", duration: { days: 2 }, tone: "success" },
];

export default function EventTrayVariant({
  side,
  density,
  state,
}: CombinationOf<typeof eventTray>) {
  return (
    <EventCalendar
      aria-label={`Calendar, ${side}, ${density}, ${state}`}
      events={[{ id: "lunch", title: "Lunch", start: "2026-12-24T11:00", end: "2026-12-24T12:00" }]}
      date="2026-12-23"
      now="2026-12-23T09:40:00Z"
      views={["week"]}
      locale="en-GB"
      timeZone="Europe/London"
      onEventPlace={state === "only to read" ? undefined : () => {}}
      className="w-4xl max-w-full"
    >
      <EventCalendarHeader>
        <EventCalendarTitle />
      </EventCalendarHeader>
      <EventTray
        side={side}
        density={density}
        items={state === "empty" ? [] : items}
        collapsible={state === "folded"}
        defaultOpen={state !== "folded"}
      >
        <EventCalendarContent>
          <EventCalendarWeek days={3} startHour={9} endHour={13} />
        </EventCalendarContent>
      </EventTray>
    </EventCalendar>
  );
}
