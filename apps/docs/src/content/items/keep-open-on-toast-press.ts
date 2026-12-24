import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "keep-open-on-toast-press",
  title: "Keep open on toast press",
  description: "Keeps a Dialog, Drawer or Popover open when a toast is pressed.",
} as const satisfies Item;
