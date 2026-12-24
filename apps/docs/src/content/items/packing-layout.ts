import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "packing-layout",
  title: "Packing layout",
  description: "Packs circles tightly side by side, and circles inside circles.",
} as const satisfies Item;
