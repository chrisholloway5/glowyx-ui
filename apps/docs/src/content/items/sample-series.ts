import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sample-series",
  title: "Sample Series",
  description: "Believable invented figures that are the same on every machine and every day.",
} as const satisfies Item;
