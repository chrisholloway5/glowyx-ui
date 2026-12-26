import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "event-drag-math",
  title: "Event Drag Math",
  description: "The sums behind useEventDrag: when an event is, once it was moved or stretched.",
  size: {
    limit: 2800,
    why: "Days, hours and columns of people, in zones whose clocks change, for moves, both edges, new events and the steps of the arrow keys.",
  },
} as const satisfies Item;
