import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "arc-diagram-layout",
  title: "Arc Diagram Layout",
  description: "The order of an arc diagram's row, its arcs, and which names have room.",
} as const satisfies Item;
