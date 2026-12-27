import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "arc-diagram-text",
  title: "Arc Diagram Text",
  description: "What an arc diagram says of each name, and the words it writes itself.",
  exports: ["ArcDiagramText"],
} as const satisfies Item;
