import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "event-calendar-more",
  title: "Event Calendar More",
  description: "The events of a day that there is no room for, in a list behind their count.",
} as const satisfies Item;
