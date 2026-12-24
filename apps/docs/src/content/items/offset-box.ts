import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "offset-box",
  title: "Offset Box",
  description: "Where an element lies in another one, whatever is tilted or scrolled.",
} as const satisfies Item;
