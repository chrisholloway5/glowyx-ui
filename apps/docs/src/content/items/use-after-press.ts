import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-after-press",
  title: "useAfterPress",
  description: "Waits until the mouse is let go, so that nothing moves away from under a press.",
} as const satisfies Item;
