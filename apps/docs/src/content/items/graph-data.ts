import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "graph-data",
  title: "Graph Data",
  description: "Checks nodes and links once for every chart that draws connections.",
  exports: ["GraphLink", "GraphNode"],
} as const satisfies Item;
