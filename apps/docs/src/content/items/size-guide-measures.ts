import type { Item } from "../item.ts";

// Without `exports`: Size Guide hands on the types of its sizes, and the rest is its own.
export default {
  kind: "lib",
  id: "size-guide-measures",
  title: "Size Guide Measures",
  description: "Writes centimetres in inches as a tape has them, and finds a size by its measures.",
} as const satisfies Item;
