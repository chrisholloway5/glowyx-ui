import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "theme-script",
  title: "Theme script",
  description: "Sets the stored mode and theme before the first paint, so that no page flashes.",
  exports: [
    "ThemeMode",
    "ThemeScript",
    "ThemeScriptOptions",
    "ThemeScriptProps",
    "settingsFromCookie",
    "themeScript",
  ],
} as const satisfies Item;
