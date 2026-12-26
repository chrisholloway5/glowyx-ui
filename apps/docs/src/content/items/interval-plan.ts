import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "interval-plan",
  title: "Interval Plan",
  description: "All phases of an Interval Timer one after the other, and which one it is.",
} as const satisfies Item;
