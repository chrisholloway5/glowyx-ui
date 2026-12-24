import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-text-overlay",
  title: "useTextOverlay",
  description: "Moves copies of letters or lines while the real text stays one piece.",
} as const satisfies Item;
