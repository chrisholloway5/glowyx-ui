import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "force-layout",
  title: "Force layout",
  description: "Spreads a network out so that linked nodes stand together.",
  exports: ["ForceLayoutOptions", "ForceLink", "ForceNode", "ForcePosition", "forceLayout"],
  size: {
    limit: 3400,
    why: "The forces, their quadtree, the packing of loose parts and the places for new nodes make one picture together, and a package for the forces alone would be larger.",
  },
} as const satisfies Item;
