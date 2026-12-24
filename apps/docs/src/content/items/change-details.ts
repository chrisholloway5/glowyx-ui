import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "change-details",
  title: "Change Details",
  description: "The reason, the event and cancel, for a change that no part of Base UI made.",
} as const satisfies Item;
