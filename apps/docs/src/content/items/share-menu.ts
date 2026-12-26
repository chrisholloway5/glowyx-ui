import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "share-menu",
  title: "Share Menu",
  description: "Share Actions in a menu that one button opens.",
  exports: ["ShareMenu", "ShareMenuProps"],
} as const satisfies Item;
