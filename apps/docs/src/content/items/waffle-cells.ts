import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "waffle-cells",
  title: "Waffle Cells",
  description: "How the parts of a whole share out a number of squares, and where each stands.",
} as const satisfies Item;
