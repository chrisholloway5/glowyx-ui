import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sankey-layout",
  title: "Sankey Layout",
  description: "Places the stages, nodes and ribbons of a flow with few crossings.",
  size: {
    limit: 2_900,
    why: "It holds the whole geometry of a flow: columns, order, sizes that fit the box, and the ways back of cycles, which other layouts refuse. Half of it alone would draw nothing.",
  },
} as const satisfies Item;
