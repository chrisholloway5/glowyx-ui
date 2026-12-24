import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "theme-settings",
  title: "Theme Settings",
  description: "The names of all looks an app can switch, and the classes that belong to them.",
  exports: ["ThemeSettings", "themeClasses", "themeSettings"],
} as const satisfies Item;
