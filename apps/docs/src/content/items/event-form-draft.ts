import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "event-form-draft",
  title: "Event Form Draft",
  description: "What an Event Form works on, and the event and rules it gives back.",
} as const satisfies Item;
