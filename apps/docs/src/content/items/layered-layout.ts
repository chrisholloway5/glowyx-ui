import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "layered-layout",
  title: "Layered layout",
  description: "Places steps and their arrows in layers, for flow charts.",
  exports: [
    "LayeredBox",
    "LayeredLayout",
    "LayeredLayoutOptions",
    "LayeredLink",
    "LayeredNode",
    "LayeredPoint",
    "LayeredSize",
    "layeredLayout",
  ],
  size: {
    limit: 4200,
    why: "Layers, order, places and routes each need the one before, and nobody can use a part of them. A package for the same job is many times as large.",
  },
} as const satisfies Item;
