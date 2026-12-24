import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-focus-in-sight",
  title: "useFocusInSight",
  description: "Scrolls to a focused control that a sticky or moved layer keeps out of sight.",
} as const satisfies Item;
