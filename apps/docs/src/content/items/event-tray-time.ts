import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "event-tray-time",
  title: "Event Tray Time",
  description: "Finds when something without a time can be, on a day of a calendar.",
} as const satisfies Item;
