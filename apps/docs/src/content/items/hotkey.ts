import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "hotkey",
  title: "Hotkey",
  description: "Reads, matches and writes keyboard shortcuts such as mod+k, on every layout.",
  exports: [
    "parseHotkey",
    "matchesHotkey",
    "hotkeyParts",
    "hotkeyAria",
    "isEditable",
    "isApple",
    "Hotkey",
  ],
} as const satisfies Item;
