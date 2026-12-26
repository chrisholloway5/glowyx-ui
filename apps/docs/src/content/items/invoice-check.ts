import type { Item } from "../item.ts";

// Without `exports`: Invoice warns with it while one develops, and nobody else needs it.
export default {
  kind: "lib",
  id: "invoice-check",
  title: "Invoice Check",
  description: "Finds out whether the lines, the taxes and the total of a bill agree.",
} as const satisfies Item;
