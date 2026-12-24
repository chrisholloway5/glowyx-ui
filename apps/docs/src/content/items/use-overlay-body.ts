import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-overlay-body",
  title: "Overlay Body",
  description: "Makes a window's body scroll well: lines at its edges and a Tab stop when needed.",
} as const satisfies Item;
