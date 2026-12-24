import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chip-styles",
  title: "Chip Styles",
  description: "The small removable box for a chosen value, as fields show it.",
  exports: ["ChipTone", "chipClasses"],
} as const satisfies Item;
