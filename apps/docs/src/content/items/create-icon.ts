import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "create-icon",
  title: "Create icon",
  description: "Makes an icon's component from its paths, with a size, a title and a mirror image.",
} as const satisfies Item;
