import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "mute-window-value",
  title: "Mute Window Value",
  description: "What the fields of Mute Window hold, and the window that comes of them.",
  exports: ["MuteValue"],
} as const satisfies Item;
