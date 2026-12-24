import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "link-mark",
  title: "Link Mark",
  description: "The arrow after a link to another site, and how Link finds out that it is one.",
} as const satisfies Item;
