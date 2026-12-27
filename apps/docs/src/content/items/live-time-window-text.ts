import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "live-time-window-text",
  title: "Live Time Window Text",
  description: "Reads a typed length of time, or two times of day, for a Live Time Window.",
} as const satisfies Item;
