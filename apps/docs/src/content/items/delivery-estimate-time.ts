import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "delivery-estimate-time",
  title: "Delivery Estimate Time",
  description: "What is true of a delivery at a moment, and how long until that changes.",
} as const satisfies Item;
