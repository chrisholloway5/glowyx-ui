import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "org-chart-people",
  title: "Org Chart People",
  description: "Reads the people of an Org Chart once: who is below whom, and how many.",
} as const satisfies Item;
