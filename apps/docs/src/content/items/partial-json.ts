import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "partial-json",
  title: "Partial JSON",
  description: "Reads JSON that is still arriving, and says which part of it is complete.",
  exports: ["parsePartialJson", "PartialJson", "PartialJsonValue"],
} as const satisfies Item;
