import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "mute-window-preview",
  title: "Mute Window Preview",
  description: "Asks what Mute Window would have kept quiet, once its fields rest.",
} as const satisfies Item;
