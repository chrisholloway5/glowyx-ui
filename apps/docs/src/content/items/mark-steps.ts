import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "mark-steps",
  title: "Mark Steps",
  description:
    "Where a key leads in a chart whose marks lie in a grid, a ring, a tree or on a map.",
} as const satisfies Item;
