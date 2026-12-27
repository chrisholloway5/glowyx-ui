import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "late-menu",
  title: "Late Menu",
  description: "A Menu that comes after the page, for the few lines that most people never open.",
} as const satisfies Item;
