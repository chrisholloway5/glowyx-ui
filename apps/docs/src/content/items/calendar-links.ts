import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "calendar-links",
  title: "Calendar Links",
  description: "Addresses that open an event in a calendar on the web, for its reader to save.",
  exports: ["CalendarLink", "CalendarLinkEvent", "CalendarLinkName", "calendarLinks"],
} as const satisfies Item;
