import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "bar-race-chart-ranks",
  title: "Bar Race Chart Ranks",
  description: "Who is in which place at each time, and where a bar is on the way to the next.",
} as const satisfies Item;
