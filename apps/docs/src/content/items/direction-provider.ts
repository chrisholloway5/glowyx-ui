import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "direction-provider",
  title: "Direction provider",
  description: "Tells the components that the app reads from right to left.",
  exports: ["DirectionProvider", "DirectionProviderProps"],
  packageOnly: true,
} as const satisfies Item;
