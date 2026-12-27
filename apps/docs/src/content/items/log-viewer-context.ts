import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "log-viewer-context",
  title: "Log Viewer Context",
  description: "What a Log Viewer tells its toolbar.",
} as const satisfies Item;
