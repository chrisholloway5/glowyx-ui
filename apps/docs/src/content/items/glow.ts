import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "glow",
  title: "Glow",
  description:
    "The theme's three lights, with help to deepen one for text and to fill in missing colours.",
} as const satisfies Item;
