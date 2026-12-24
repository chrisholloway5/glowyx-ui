import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "dialog-frame",
  title: "Dialog frame",
  description: "The frame that Dialog, Alert Dialog and Drawer share.",
} as const satisfies Item;
