import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "duration-parts",
  title: "Duration Parts",
  description: "The sums of a length of time that somebody fills in part by part.",
} as const satisfies Item;
