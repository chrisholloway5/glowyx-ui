import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "log-viewer-toolbar",
  title: "Log Viewer Toolbar",
  description: "The search, levels, wrapping, pausing and download of a Log Viewer.",
  exports: ["LogToolbar", "LogToolbarLabels", "LogToolbarProps"],
} as const satisfies Item;
