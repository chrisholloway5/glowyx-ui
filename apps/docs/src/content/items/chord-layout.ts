import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chord-layout",
  title: "Chord Layout",
  description: "Shares a circle among groups and joins them with ribbons.",
} as const satisfies Item;
