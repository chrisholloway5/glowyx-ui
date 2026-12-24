import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sheet-heights",
  title: "Sheet Heights",
  description: "Works out the heights at which a bottom sheet rests, in pixels.",
} as const satisfies Item;
