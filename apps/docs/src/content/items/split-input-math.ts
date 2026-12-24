import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "split-input-math",
  title: "Split Input Math",
  description: "Shares a total between several in whole steps, without losing any of it.",
  exports: ["splitEvenly"],
} as const satisfies Item;
