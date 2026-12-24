import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "add-on-rules",
  title: "Add-on Rules",
  description: "What extras cost, which are free and which are missing, for Add-on Picker.",
} as const satisfies Item;
