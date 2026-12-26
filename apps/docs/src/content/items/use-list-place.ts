import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-list-place",
  title: "useListPlace",
  description: "Brings people back to the same product in a list when they return from its page.",
  // The lists of a shop stand on it, and whoever copies one gets it from the package.
  exports: ["UseListPlaceOptions", "UseListPlaceReturn", "useListPlace"],
} as const satisfies Item;
