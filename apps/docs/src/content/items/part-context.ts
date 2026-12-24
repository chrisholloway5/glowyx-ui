import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "part-context",
  title: "createPartContext",
  description: "A context for a component made of parts, with a clear error when one stands alone.",
  exports: ["createPartContext"],
} as const satisfies Item;
