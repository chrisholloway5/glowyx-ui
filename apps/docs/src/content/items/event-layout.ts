import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "event-layout",
  title: "Event Layout",
  description: "Places events that overlap side by side, and long ones over the weeks they span.",
  exports: [
    "CalendarEvent",
    "EventSpan",
    "LayoutDayOptions",
    "DayEventBox",
    "LayoutWeekOptions",
    "WeekEventBar",
    "WeekLayout",
    "FittedLanes",
    "eventSpan",
    "eventsOnDay",
    "layoutDayEvents",
    "layoutWeekEvents",
    "fitEventLanes",
  ],
} as const satisfies Item;
