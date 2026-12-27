import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "slugify",
  title: "Slugify",
  description: "Makes a readable web address part from a title, in any language.",
  exports: ["slugify", "SlugifyOptions"],
} as const satisfies Item;
