import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "bar-focus",
  title: "Bar focus",
  description:
    "Keeps the page still when somebody goes with the keys into a bar that sticks to an edge.",
} as const satisfies Item;
