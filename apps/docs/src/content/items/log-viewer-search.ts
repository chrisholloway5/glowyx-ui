import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "log-viewer-search",
  title: "Log Viewer Search",
  description: "The hits of a Log Viewer's search, and going from one to the next.",
} as const satisfies Item;
