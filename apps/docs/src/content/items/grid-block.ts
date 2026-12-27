import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "grid-block",
  title: "Grid Block",
  description: "Blocks of a Data Grid's cells as text for the clipboard, back from it, and run on.",
} as const satisfies Item;
