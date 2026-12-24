import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "dock-lens",
  title: "Dock lens",
  description: "Works out where Dock's icons and labels go as they grow under the pointer.",
} as const satisfies Item;
