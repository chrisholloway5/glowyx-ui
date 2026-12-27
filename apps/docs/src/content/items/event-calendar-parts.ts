import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "event-calendar-parts",
  title: "Event Calendar Parts",
  description:
    "What the week and the month draw alike: an event to move, and the list behind a count.",
} as const satisfies Item;
