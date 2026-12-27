import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "event-time-text",
  title: "Event Time Text",
  description: "Writes when a calendar's event is, with its day, as people say it.",
} as const satisfies Item;
