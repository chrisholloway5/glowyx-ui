import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "log-viewer-copy",
  title: "Log Viewer Copy",
  description: "Marks and copies the lines of a Log Viewer, also those that aren't drawn.",
} as const satisfies Item;
