import {
  type CalendarEvent,
  EventCalendar,
  EventCalendarContent,
  ResourceScheduler,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/resource-scheduler.ts";

const people = [
  { id: "ana", label: "Ana Duarte" },
  { id: "bo", label: "Bo Lindqvist" },
  { id: "chen", label: "Chen Yu" },
];
const at = (
  id: string,
  resourceId: string,
  title: string,
  start: string,
  end: string,
): CalendarEvent => ({ id, resourceId, title, start, end });
const events: CalendarEvent[] = [
  at("a", "ana", "Early", "2026-12-16T06:00", "2026-12-16T09:00"),
  { ...at("b", "ana", "Course", "2026-12-16T08:00", "2026-12-16T11:00"), tone: "info" },
  { ...at("c", "bo", "Leave", "2026-12-15", "2026-12-18"), tone: "success" },
  { ...at("d", "chen", "Late", "2026-12-17T09:00", "2026-12-17T12:00"), tone: "warning" },
];

export default function ResourceSchedulerVariant({
  scale,
  rowHeight,
  bar,
  state,
}: CombinationOf<typeof item>) {
  return (
    <EventCalendar
      aria-label={`Plan, ${scale}, ${rowHeight}, ${bar}, ${state}`}
      events={state === "empty" || state === "loading" ? [] : events}
      loading={state === "loading"}
      eventVariant={bar}
      editable={state !== "read-only"}
      onEventChange={() => {}}
      date="2026-12-16"
      now="2026-12-16T07:40:00Z"
      views={["resources"]}
      locale="en-GB"
      timeZone="Europe/London"
      className="w-2xl max-w-full overflow-hidden"
    >
      <EventCalendarContent className="border-t-0">
        <ResourceScheduler
          resources={state === "empty" || state === "loading" ? [] : people}
          scale={scale}
          span={scale === "week" ? { unit: "week", count: 6 } : undefined}
          rowHeight={rowHeight}
          startHour={6}
          endHour={13}
          scrollTo="06:00"
        />
      </EventCalendarContent>
    </EventCalendar>
  );
}
