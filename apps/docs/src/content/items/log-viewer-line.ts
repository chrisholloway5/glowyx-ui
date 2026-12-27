import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "log-viewer-line",
  title: "Log Viewer Line",
  description: "One line of a Log Viewer, with terminal colours and the hits of a search.",
  exports: [],
} as const satisfies Item;
