import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "shortcut-keys",
  title: "Shortcut Keys",
  description: "Draws a keyboard shortcut in keys, as each system writes it.",
  exports: ["ShortcutKeys", "ShortcutKeysLabels", "ShortcutKeysOwnProps", "ShortcutKeysProps"],
} as const satisfies Item;
