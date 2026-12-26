import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "event-drag-math",
  title: "Event Drag Math",
  description: "The sums behind useEventDrag: when an event is, once it was moved or stretched.",
  size: {
    limit: 3000,
    why: "Days, hours, and columns and rows of people, in zones whose clocks change, for moves, both edges, new events and the steps of the arrow keys. In a row it goes on over midnight and keeps two equal hours apart.",
  },
} as const satisfies Item;
