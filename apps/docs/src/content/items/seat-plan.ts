import type { Item } from "../item.ts";

// Without `exports`: Seat Picker passes on what people need of it.
export default {
  kind: "lib",
  id: "seat-plan",
  title: "Seat Plan",
  description: "Lays out the seats of a hall, finds the next one over and the best free together.",
} as const satisfies Item;
