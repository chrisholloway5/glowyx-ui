import type { Item } from "../item.ts";

// Without `exports`: the list templates take it from its own file, and it stays out of glowyx-ui.
export default {
  kind: "lib",
  id: "use-list-place",
  title: "useListPlace",
  description: "Brings people back to the same product in a list when they return from its page.",
} as const satisfies Item;
