import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "state-marks",
  title: "State Marks",
  description: "What draws the marks of an icon in a state, and cuts out the room they need.",
} as const satisfies Item;
