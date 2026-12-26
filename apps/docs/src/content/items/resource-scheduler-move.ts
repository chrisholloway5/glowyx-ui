import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "resource-scheduler-move",
  title: "Resource Scheduler Move",
  description:
    "The panel of an event in a Resource Scheduler, with fields to move it without dragging.",
} as const satisfies Item;
