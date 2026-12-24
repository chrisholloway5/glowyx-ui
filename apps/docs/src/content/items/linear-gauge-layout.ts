import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "linear-gauge-layout",
  title: "Linear Gauge Layout",
  description: "Which numbers of a scale have room, and where the labels of close pointers go.",
} as const satisfies Item;
