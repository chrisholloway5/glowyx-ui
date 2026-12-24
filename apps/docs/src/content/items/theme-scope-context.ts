import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "theme-scope-context",
  title: "Theme Scope Context",
  description: "What a Theme Scope tells the popups opened inside it.",
} as const satisfies Item;
