import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "toggle-style",
  title: "Toggle style",
  description: "How a toggle group passes its variant and size to its toggles.",
} as const satisfies Item;
