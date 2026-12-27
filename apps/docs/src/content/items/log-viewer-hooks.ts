import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "log-viewer-hooks",
  title: "Log Viewer Hooks",
  description: "The words of a Log Viewer, how it follows the end and how it says new errors.",
  exports: [],
} as const satisfies Item;
