import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "window-layout",
  title: "Window Layout",
  description: "Tells the parts of a dialog or a drawer how their window scrolls.",
} as const satisfies Item;
