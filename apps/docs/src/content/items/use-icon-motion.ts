import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-icon-motion",
  title: "useIconMotion",
  description: "Plays the movement of an icon's parts when its button is hovered or focused.",
  exports: ["useIconMotion", "IconMotionActions", "IconMotionOptions"],
} as const satisfies Item;
