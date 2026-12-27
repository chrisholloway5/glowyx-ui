import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "settings-leave",
  title: "Settings Leave",
  description: "The question of a settings form before somebody leaves with changes.",
} as const satisfies Item;
