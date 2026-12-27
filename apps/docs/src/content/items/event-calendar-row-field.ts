import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "event-calendar-row-field",
  title: "Event Calendar Row Field",
  description: "The field that asks whose row an event is for, in a plan of people or things.",
} as const satisfies Item;
