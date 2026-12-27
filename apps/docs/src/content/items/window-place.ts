import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "window-place",
  title: "Window Place",
  description: "Keeps a window's size and place where people can still take hold of it.",
} as const satisfies Item;
