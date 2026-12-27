import type { Item } from "../item.ts";

// Without `exports`: Barcode's own part, and it stays out of glowyx-ui.
export default {
  kind: "lib",
  id: "barcode-check",
  title: "Barcode Check",
  description: "Says in development when a barcode is wider than its box.",
} as const satisfies Item;
