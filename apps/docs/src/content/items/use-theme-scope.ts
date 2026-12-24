import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-theme-scope",
  title: "useThemeScope",
  description: "Hands the classes of a Theme Scope to the popups opened inside it.",
  exports: ["useThemeScope"],
} as const satisfies Item;
